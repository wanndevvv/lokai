from __future__ import annotations

import math
from typing import Any

from app.schemas.models import AnalyzeRequest, CapitalPlanRequest, LocationIn


CRITERIA = ["keramaian", "target_pasar", "persaingan", "sewa"]
CRITERIA_LABELS = {
    "keramaian": "Tingkat keramaian area",
    "target_pasar": "Kesesuaian target pasar",
    "persaingan": "Tingkat persaingan sejenis (cost)",
    "sewa": "Kesesuaian biaya sewa (cost)",
}
RI_TABLE = {1: 0.0, 2: 0.0, 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45}


def _safe_div(a: float, b: float) -> float:
    return a / b if b else 0.0


def _clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def _is_close(a: float, b: float, eps: float = 1e-9) -> bool:
    return abs(a - b) <= eps


def filter_locations(req: AnalyzeRequest) -> list[LocationIn]:
    """Filter lokasi berdasarkan kecamatan (jika ada) dan budget (longgar)."""
    result: list[LocationIn] = []
    budget = req.preferensi.budget_sewa_max
    for loc in req.locations:
        if req.district and loc.district_id is not None and loc.district_id != req.district.id:
            continue
        # Budget filter longgar: izinkan sampai 20% di atas budget agar trade-off masih terlihat
        if budget is not None and budget > 0 and loc.sewa_per_bulan > budget * 1.2:
            continue
        result.append(loc)

    # Jika filter budget terlalu ketat sampai kosong, fallback ke semua lokasi di district
    if not result:
        for loc in req.locations:
            if req.district and loc.district_id is not None and loc.district_id != req.district.id:
                continue
            result.append(loc)
    return result


def count_competitors(loc: LocationIn, category_id: int) -> int:
    return sum(1 for b in loc.businesses if b.category_id == category_id)


def score_target_match(loc: LocationIn, target_pasar: str) -> float:
    """Skor 1-5: benefit (makin cocok makin tinggi)."""
    mapping = {
        "kampus": loc.dekat_kampus,
        "sekolah": loc.dekat_sekolah,
        "kantor": loc.dekat_kantor,
    }
    if target_pasar == "campuran":
        hits = sum([loc.dekat_kampus, loc.dekat_sekolah, loc.dekat_kantor])
        return {0: 1.0, 1: 3.0, 2: 4.0, 3: 5.0}.get(hits, 1.0)
    return 5.0 if mapping.get(target_pasar, False) else 1.0


def score_sewa_fit(sewa_per_bulan: int, budget_max: int | None) -> float:
    """
    Skor 1-5 untuk kecocokan sewa terhadap budget.
    Ini cost di TOPSIS nanti dipakai melalui nilai 'sewa_cost' (sewa aktual),
    tapi skor ini berguna untuk penjelasan. Kita juga pakai sewa_cost numerik.
    """
    if not budget_max or budget_max <= 0:
        return 3.0
    ratio = sewa_per_bulan / budget_max
    if ratio <= 0.6:
        return 5.0
    if ratio <= 0.85:
        return 4.0
    if ratio <= 1.0:
        return 3.0
    if ratio <= 1.2:
        return 2.0
    return 1.0


def build_decision_matrix(req: AnalyzeRequest, locations: list[LocationIn]) -> dict[str, Any]:
    rows: list[dict[str, Any]] = []
    budget = req.preferensi.budget_sewa_max
    for loc in locations:
        competitors = count_competitors(loc, req.category.id)
        target_match = score_target_match(loc, req.preferensi.target_pasar)
        # sewa_cost: makin besar makin buruk. Jika budget ada, pakai rasio agar stabil;
        # jika tidak ada, pakai nominal sewa.
        if budget and budget > 0:
            sewa_cost = round(loc.sewa_per_bulan / budget, 6)
        else:
            sewa_cost = float(loc.sewa_per_bulan)
        rows.append(
            {
                "location_id": loc.id,
                "nama_jalan": loc.nama_jalan,
                "latitude": loc.latitude,
                "longitude": loc.longitude,
                "alternatives": {
                    "keramaian": float(loc.tingkat_keramaian),   # benefit
                    "target_pasar": float(target_match),          # benefit
                    "persaingan": float(competitors),              # cost
                    "sewa": float(sewa_cost),                      # cost
                },
                "raw": {
                    "tingkat_keramaian": loc.tingkat_keramaian,
                    "dekat_kampus": loc.dekat_kampus,
                    "dekat_sekolah": loc.dekat_sekolah,
                    "dekat_kantor": loc.dekat_kantor,
                    "kompetitor_sejenis": competitors,
                    "sewa_per_bulan": loc.sewa_per_bulan,
                    "min_sewa_bulan": loc.min_sewa_bulan,
                    "budget_sewa_max": budget,
                    "skor_kesesuaian_target": target_match,
                    "skor_kesesuaian_sewa": score_sewa_fit(loc.sewa_per_bulan, budget),
                },
            }
        )
    return {
        "criteria": CRITERIA,
        "criteria_labels": CRITERIA_LABELS,
        "attribute_types": {
            "keramaian": "benefit",
            "target_pasar": "benefit",
            "persaingan": "cost",
            "sewa": "cost",
        },
        "rows": rows,
    }


def _base_pairwise_matrix() -> list[list[float]]:
    # Urutan: keramaian, target_pasar, persaingan, sewa
    # Matriks seimbang (semua sama penting)
    return [
        [1.0, 1.0, 1.0, 1.0],
        [1.0, 1.0, 1.0, 1.0],
        [1.0, 1.0, 1.0, 1.0],
        [1.0, 1.0, 1.0, 1.0],
    ]


def _set_pref(matrix: list[list[float]], i: int, j: int, value: float) -> None:
    matrix[i][j] = float(value)
    matrix[j][i] = float(1.0 / value)


def build_ahp_matrix(preferensi: Any, catatan_revisi: str | None = None) -> dict[str, Any]:
    m = _base_pairwise_matrix()
    idx = {name: i for i, name in enumerate(CRITERIA)}
    prioritas = (getattr(preferensi, "prioritas", None) or "seimbang").lower()
    target_pasar = (getattr(preferensi, "target_pasar", None) or "campuran").lower()
    budget = getattr(preferensi, "budget_sewa_max", None)

    # Penyesuaian bobot berdasarkan prioritas utama
    if prioritas == "ramai":
        _set_pref(m, idx["keramaian"], idx["persaingan"], 3)
        _set_pref(m, idx["keramaian"], idx["sewa"], 3)
        _set_pref(m, idx["keramaian"], idx["target_pasar"], 2)
    elif prioritas == "target_pasar":
        _set_pref(m, idx["target_pasar"], idx["keramaian"], 3)
        _set_pref(m, idx["target_pasar"], idx["persaingan"], 3)
        _set_pref(m, idx["target_pasar"], idx["sewa"], 2)
    elif prioritas == "minim_persaingan":
        _set_pref(m, idx["persaingan"], idx["keramaian"], 3)
        _set_pref(m, idx["persaingan"], idx["target_pasar"], 2)
        _set_pref(m, idx["persaingan"], idx["sewa"], 2)
    elif prioritas == "hemat_sewa":
        _set_pref(m, idx["sewa"], idx["keramaian"], 3)
        _set_pref(m, idx["sewa"], idx["target_pasar"], 2)
        _set_pref(m, idx["sewa"], idx["persaingan"], 2)
    else:  # seimbang
        # sedikit dorong target_pasar bila user spesifik
        if target_pasar in {"kampus", "sekolah", "kantor"}:
            _set_pref(m, idx["target_pasar"], idx["persaingan"], 2)

    # Jika user punya budget ketat, naikkan sedikit kepentingan sewa
    if budget and budget > 0 and budget <= 3_000_000 and prioritas != "ramai":
        cur = m[idx["sewa"]][idx["keramaian"]]
        if cur <= 1.0:
            _set_pref(m, idx["sewa"], idx["keramaian"], 2)

    # Penyesuaian sederhana dari catatan revisi
    note = (catatan_revisi or "").lower()
    if note:
        if any(k in note for k in ["murah", "hemat", "sewa", "budget"]):
            _set_pref(m, idx["sewa"], idx["keramaian"], max(m[idx["sewa"]][idx["keramaian"]], 2))
            _set_pref(m, idx["sewa"], idx["persaingan"], max(m[idx["sewa"]][idx["persaingan"]], 2))
        if any(k in note for k in ["ramai", "traffic", "keramaian"]):
            _set_pref(m, idx["keramaian"], idx["sewa"], max(m[idx["keramaian"]][idx["sewa"]], 2))
        if any(k in note for k in ["kampus", "sekolah", "kantor", "target"]):
            _set_pref(m, idx["target_pasar"], idx["persaingan"], max(m[idx["target_pasar"]][idx["persaingan"]], 2))
        if any(k in note for k in ["kompetitor", "pesaing", "saingan"]):
            _set_pref(m, idx["persaingan"], idx["keramaian"], max(m[idx["persaingan"]][idx["keramaian"]], 2))

    return {
        "criteria_order": CRITERIA,
        "matrix": m,
        "scale_note": "Saaty 1-9 (1=sama penting, 3=sedikit lebih penting, 5=lebih penting, dst).",
    }


def compute_ahp_weights(matrix: list[list[float]], criteria: list[str]) -> dict[str, Any]:
    n = len(criteria)
    if n == 0:
        return {"weights": {}, "lambda_max": 0.0, "ci": 0.0, "cr": 0.0, "is_consistent": True}

    # Geometric mean method
    gm: list[float] = []
    for i in range(n):
        prod = 1.0
        for j in range(n):
            prod *= max(matrix[i][j], 1e-9)
        gm.append(prod ** (1.0 / n))
    gm_sum = sum(gm) or 1.0
    weights = [v / gm_sum for v in gm]

    # Consistency ratio
    # A*w
    aw = []
    for i in range(n):
        s = 0.0
        for j in range(n):
            s += matrix[i][j] * weights[j]
        aw.append(s)
    lambda_max = sum((_safe_div(aw[i], weights[i]) if weights[i] else 0.0) for i in range(n)) / n
    ci = (lambda_max - n) / (n - 1) if n > 1 else 0.0
    ri = RI_TABLE.get(n, 1.45)
    cr = _safe_div(ci, ri) if ri else 0.0

    weights_map = {criteria[i]: round(weights[i], 6) for i in range(n)}
    return {
        "weights": weights_map,
        "lambda_max": round(lambda_max, 6),
        "ci": round(ci, 6),
        "ri": ri,
        "cr": round(cr, 6),
        "is_consistent": cr <= 0.10,
    }


def run_topsis(decision_matrix: dict[str, Any], weights: dict[str, float]) -> dict[str, Any]:
    rows = decision_matrix.get("rows", [])
    criteria = decision_matrix.get("criteria", CRITERIA)
    attr_types = decision_matrix.get("attribute_types", {})

    if not rows:
        return {"ranking": [], "ideal_best": {}, "ideal_worst": {}, "distance": []}

    # Step 1: vector normalization
    norms: dict[str, float] = {}
    for c in criteria:
        s = sum(float(r["alternatives"].get(c, 0.0)) ** 2 for r in rows)
        norms[c] = math.sqrt(s)

    normalized_rows = []
    for r in rows:
        norm_vals = {}
        for c in criteria:
            denom = norms.get(c, 0.0)
            norm_vals[c] = _safe_div(float(r["alternatives"].get(c, 0.0)), denom)
        normalized_rows.append({"location_id": r["location_id"], "norm": norm_vals})

    # Step 2: weighted normalized matrix
    weighted_rows = []
    for r in normalized_rows:
        wvals = {}
        for c in criteria:
            wvals[c] = float(weights.get(c, 0.0)) * r["norm"][c]
        weighted_rows.append({"location_id": r["location_id"], "weighted": wvals})

    # Step 3: ideal best / worst
    ideal_best: dict[str, float] = {}
    ideal_worst: dict[str, float] = {}
    for c in criteria:
        col = [wr["weighted"][c] for wr in weighted_rows]
        if not col:
            ideal_best[c] = 0.0
            ideal_worst[c] = 0.0
            continue
        if attr_types.get(c, "benefit") == "benefit":
            ideal_best[c] = max(col)
            ideal_worst[c] = min(col)
        else:  # cost
            ideal_best[c] = min(col)
            ideal_worst[c] = max(col)

    # Step 4/5: distances and closeness coefficient
    distances = []
    for wr in weighted_rows:
        d_plus = math.sqrt(sum((wr["weighted"][c] - ideal_best[c]) ** 2 for c in criteria))
        d_minus = math.sqrt(sum((wr["weighted"][c] - ideal_worst[c]) ** 2 for c in criteria))
        cc = _safe_div(d_minus, (d_plus + d_minus))
        distances.append(
            {
                "location_id": wr["location_id"],
                "d_plus": round(d_plus, 8),
                "d_minus": round(d_minus, 8),
                "cc": round(cc, 8),
            }
        )

    # sort desc by cc
    distances_sorted = sorted(distances, key=lambda x: (x["cc"], x["d_minus"]), reverse=True)
    ranking = []
    for i, item in enumerate(distances_sorted, start=1):
        ranking.append({**item, "peringkat": i})

    # pack details by location for easy lookup
    norm_map = {r["location_id"]: r["norm"] for r in normalized_rows}
    weighted_map = {r["location_id"]: r["weighted"] for r in weighted_rows}
    dist_map = {r["location_id"]: r for r in ranking}

    return {
        "criteria": criteria,
        "weights": {c: round(float(weights.get(c, 0.0)), 6) for c in criteria},
        "normalization": norm_map,
        "weighted_matrix": weighted_map,
        "ideal_best": {c: round(v, 8) for c, v in ideal_best.items()},
        "ideal_worst": {c: round(v, 8) for c, v in ideal_worst.items()},
        "distance": distances_sorted,
        "ranking": ranking,
        "by_location": {
            loc_id: {
                "normalized": {k: round(v, 8) for k, v in norm_map.get(loc_id, {}).items()},
                "weighted": {k: round(v, 8) for k, v in weighted_map.get(loc_id, {}).items()},
                "d_plus": dist_map.get(loc_id, {}).get("d_plus"),
                "d_minus": dist_map.get(loc_id, {}).get("d_minus"),
                "cc": dist_map.get(loc_id, {}).get("cc"),
                "peringkat": dist_map.get(loc_id, {}).get("peringkat"),
            }
            for loc_id in dist_map
        },
    }


def format_candidate_reason(row: dict[str, Any], topsis_detail: dict[str, Any], weights: dict[str, float], pref_target: str) -> str:
    raw = row["raw"]
    rank = topsis_detail.get("peringkat")
    cc = topsis_detail.get("cc", 0.0)
    # find strongest weighted contribution among benefit and weakest-cost handling
    weighted = topsis_detail.get("weighted", {})

    # Simple human-readable highlights
    highlights = []
    if raw.get("skor_kesesuaian_target", 0) >= 4:
        highlights.append(f"cocok untuk target pasar {pref_target}")
    if raw.get("tingkat_keramaian", 0) >= 4:
        highlights.append("tingkat keramaian tinggi")
    if raw.get("kompetitor_sejenis", 99) <= 2:
        highlights.append("persaingan sejenis relatif rendah")
    if raw.get("skor_kesesuaian_sewa", 0) >= 4:
        highlights.append("biaya sewa masih sesuai budget")

    if not highlights:
        # fallback based on weighted values
        best_key = max(weighted.keys(), key=lambda k: weighted.get(k, 0.0)) if weighted else "keramaian"
        highlights.append(f"nilai paling seimbang pada kriteria {best_key}")

    alasan = (
        f"Peringkat {rank} (skor TOPSIS {cc:.4f}). "
        f"Lokasi ini dipilih karena {', '.join(highlights[:3])}. "
        f"Data utama: keramaian {raw.get('tingkat_keramaian')}/5, "
        f"kompetitor sejenis {raw.get('kompetitor_sejenis')} usaha, "
        f"sewa Rp{raw.get('sewa_per_bulan', 0):,}/bulan."
    ).replace(",", ".")
    return alasan


def build_capital_plan(req: CapitalPlanRequest) -> dict[str, Any]:
    # Start from templates
    items: list[dict[str, Any]] = []
    warning: list[str] = []

    for t in req.cost_templates:
        jumlah = int(t.jumlah)
        sumber = "template"
        # Replace generic sewa template with selected location rent when available
        if t.tipe == "bulanan" and "sewa" in t.nama_pos.lower():
            jumlah = int(req.location.sewa_per_bulan)
            sumber = "lokasi"
        items.append({"nama_pos": t.nama_pos, "tipe": t.tipe, "jumlah": jumlah, "sumber": sumber})

    # Ensure rent item exists
    has_rent = any(i["tipe"] == "bulanan" and "sewa" in i["nama_pos"].lower() for i in items)
    if not has_rent:
        items.append(
            {
                "nama_pos": "Sewa tempat",
                "tipe": "bulanan",
                "jumlah": int(req.location.sewa_per_bulan),
                "sumber": "lokasi",
            }
        )

    # Add starter bahan baku estimate if missing (simple heuristic)
    has_bahan = any("bahan" in i["nama_pos"].lower() for i in items)
    if not has_bahan:
        estimasi_bahan_awal = max(300_000, int(req.modal_user * 0.25)) if req.modal_user else 500_000
        items.append(
            {
                "nama_pos": "Bahan baku awal",
                "tipe": "awal",
                "jumlah": estimasi_bahan_awal,
                "sumber": "agen",
            }
        )

    total_awal = sum(i["jumlah"] for i in items if i["tipe"] == "awal")
    total_bulanan = sum(i["jumlah"] for i in items if i["tipe"] == "bulanan")

    # Scale down if modal is insufficient (prioritize rent+core items, reduce bahan baku first)
    if req.modal_user > 0 and total_awal > req.modal_user:
        over = total_awal - req.modal_user
        # reduce bahan baku awal first
        for i in items:
            if over <= 0:
                break
            if i["tipe"] == "awal" and "bahan" in i["nama_pos"].lower():
                reducible = min(over, max(0, i["jumlah"] - 100_000))
                i["jumlah"] -= reducible
                over -= reducible
                i["sumber"] = "agen"
        total_awal = sum(i["jumlah"] for i in items if i["tipe"] == "awal")
        if total_awal > req.modal_user:
            warning.append(
                "Modal awal lebih kecil dari total kebutuhan awal. Pertimbangkan konsep booth/gerobak, pre-order, atau lokasi dengan sewa lebih rendah."
            )

    # Warnings / recommendations
    if req.modal_user > 0 and req.location.sewa_per_bulan > req.modal_user:
        warning.append(
            "Sewa lokasi melebihi modal awal yang dimiliki. Agen menyarankan negosiasi sewa harian/mingguan, sistem bagi hasil, atau pilih lokasi lebih murah."
        )
    if req.modal_user > 0 and total_bulanan > req.modal_user * 1.5:
        warning.append(
            "Biaya bulanan cukup tinggi dibanding modal awal. Siapkan cadangan kas atau mulai dari skala kecil."
        )

    # Cost per portion suggestion (HPP target based on margin)
    # harga_jual * (1 - margin) = batas biaya per porsi
    biaya_per_porsi = int(max(0, round(req.harga_jual * (1 - req.target_margin))))
    # Simple operational floor estimate from monthly costs / estimated monthly portions
    estimasi_porsi_bulan = max(1, req.porsi_per_hari * req.hari_jual_per_bulan)
    biaya_operasional_per_porsi = int(round(total_bulanan / estimasi_porsi_bulan))
    if biaya_operasional_per_porsi > biaya_per_porsi:
        warning.append(
            "Estimasi biaya operasional per porsi melebihi target HPP. Pertimbangkan menaikkan harga jual, menaikkan volume, atau menekan biaya bulanan."
        )

    catatan = (
        f"Rencana disusun untuk modal Rp{req.modal_user:,} dengan target jual {req.porsi_per_hari} porsi/hari "
        f"selama {req.hari_jual_per_bulan} hari/bulan. Total kebutuhan awal Rp{total_awal:,} dan biaya bulanan Rp{total_bulanan:,}. "
        f"Target biaya per porsi (HPP) disarankan sekitar Rp{biaya_per_porsi:,}."
    ).replace(",", ".")

    return {
        "items": items,
        "warning": warning,
        "biaya_per_porsi": biaya_per_porsi,
        "hari_jual_per_bulan": req.hari_jual_per_bulan,
        "catatan_agen": catatan,
        "summary": {
            "total_biaya_awal": total_awal,
            "total_biaya_bulanan": total_bulanan,
            "estimasi_porsi_bulan": estimasi_porsi_bulan,
            "biaya_operasional_per_porsi": biaya_operasional_per_porsi,
        },
    }
