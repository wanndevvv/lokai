from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.agent.gemini import compose_candidate_reasons, run_gemini_tool_agent
from app.agent.prompts import SYSTEM_PROMPT
from app.agent.tools import (
    build_ahp_matrix,
    build_capital_plan,
    build_decision_matrix,
    compute_ahp_weights,
    filter_locations,
    format_candidate_reason,
    run_topsis,
)
from app.schemas.models import AgentStepOut, AnalyzeRequest, CandidateOut


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _step(urutan: int, nama_tool: str, inp: dict[str, Any], output: dict[str, Any], status: str = "ok") -> AgentStepOut:
    return AgentStepOut(
        urutan=urutan,
        nama_tool=nama_tool,
        input=inp,
        output=output,
        status=status,  # type: ignore[arg-type]
        created_at=_now_iso(),
    )


def _build_candidates_from_results(
    matrix: dict[str, Any],
    ahp_matrix: dict[str, Any],
    ahp: dict[str, Any],
    topsis: dict[str, Any],
    req: AnalyzeRequest,
) -> list[CandidateOut]:
    row_map = {r["location_id"]: r for r in matrix["rows"]}
    top_rows = topsis["ranking"][:3]
    candidates: list[CandidateOut] = []

    for rank_item in top_rows:
        loc_id = rank_item["location_id"]
        row = row_map[loc_id]
        detail = topsis["by_location"][loc_id]
        alasan = format_candidate_reason(row, detail, ahp["weights"], req.preferensi.target_pasar)
        if req.catatan_revisi:
            alasan += f' Catatan revisi dipertimbangkan: "{req.catatan_revisi.strip()}".'
        candidates.append(
            CandidateOut(
                location_id=loc_id,
                peringkat=detail["peringkat"],
                skor_total=round(float(detail["cc"] or 0.0), 6),
                rincian_skor={
                    "metode": {"pembobotan": "AHP", "peringkat": "TOPSIS"},
                    "ahp": {
                        "criteria_order": ahp_matrix["criteria_order"],
                        "pairwise_matrix": ahp_matrix["matrix"],
                        "weights": ahp["weights"],
                        "lambda_max": ahp["lambda_max"],
                        "ci": ahp["ci"],
                        "ri": ahp["ri"],
                        "cr": ahp["cr"],
                        "is_consistent": ahp["is_consistent"],
                    },
                    "topsis": {
                        "normalized": detail["normalized"],
                        "weighted": detail["weighted"],
                        "d_plus": detail["d_plus"],
                        "d_minus": detail["d_minus"],
                        "cc": detail["cc"],
                        "ideal_best": topsis["ideal_best"],
                        "ideal_worst": topsis["ideal_worst"],
                    },
                    "nilai_kriteria": row["alternatives"],
                    "data_lokasi": row["raw"],
                },
                alasan=alasan,
                dipilih=False,
            )
        )
    return candidates


def _apply_reasons(
    candidates: list[CandidateOut],
    reasons: list[dict[str, Any]],
    catatan_revisi: str | None,
) -> list[CandidateOut]:
    reason_map = {item["location_id"]: item["alasan"] for item in reasons}
    if not reason_map:
        return candidates
    return [
        candidate.model_copy(
            update={
                "alasan": (
                    reason_map[candidate.location_id]
                    + (
                        f' Catatan revisi dipertimbangkan: "{catatan_revisi.strip()}".'
                        if catatan_revisi
                        else ""
                    )
                )
            }
        )
        if candidate.location_id in reason_map
        else candidate
        for candidate in candidates
    ]


def analyze_locations(req: AnalyzeRequest) -> dict[str, Any]:
    steps: list[AgentStepOut] = []
    urutan = 1

    # Step 1: load/validate context
    steps.append(
        _step(
            urutan,
            "load_context",
            {
                "category": req.category.model_dump(),
                "district": req.district.model_dump() if req.district else None,
                "preferensi": req.preferensi.model_dump(),
                "catatan_revisi": req.catatan_revisi,
                "jumlah_lokasi_input": len(req.locations),
            },
            {"message": "Konteks analisis diterima"},
        )
    )
    urutan += 1

    # Primary path: Gemini native function calling over deterministic AHP/TOPSIS tools
    agent_result, agent_meta = run_gemini_tool_agent(req)

    if agent_result is not None:
        for raw_step in agent_result.get("steps", []):
            steps.append(
                _step(
                    urutan,
                    raw_step["nama_tool"],
                    raw_step["input"],
                    raw_step["output"],
                    status=raw_step.get("status", "ok"),
                )
            )
            urutan += 1

        if not agent_result.get("filtered"):
            steps.append(
                _step(
                    urutan,
                    "finalize_candidates",
                    {},
                    {"message": "Tidak ada kandidat lokasi setelah filter"},
                    status="error",
                )
            )
            return {"candidates": [], "agent_steps": [s.model_dump() for s in steps]}

        candidates = _build_candidates_from_results(
            matrix=agent_result["matrix"],
            ahp_matrix=agent_result["ahp_matrix"],
            ahp=agent_result["ahp"],
            topsis=agent_result["topsis"],
            req=req,
        )

        reasons = agent_result.get("reasons") or []
        final_mode = "gemini_tool_calling"
        if not reasons:
            # If the agent finished tool calls without valid JSON reasons, ask Gemini once more
            fallback_reasons, reason_meta = compose_candidate_reasons(
                candidates=[c.model_dump() for c in candidates],
                ahp_weights=agent_result["ahp"]["weights"],
                preferensi=req.preferensi.model_dump(),
                catatan_revisi=req.catatan_revisi,
            )
            if reason_meta.get("llm_used"):
                reasons = fallback_reasons

        candidates = _apply_reasons(candidates, reasons, req.catatan_revisi)

        steps.append(
            _step(
                urutan,
                "compose_reasoning",
                {
                    "top_location_ids": [c.location_id for c in candidates],
                    "catatan_revisi": req.catatan_revisi,
                    **agent_meta,
                    "system_prompt_preview": SYSTEM_PROMPT.strip()[:160],
                },
                {
                    "jumlah_kandidat": len(candidates),
                    "reasons_generated": True,
                    "mode": final_mode,
                    "tools_called": agent_meta.get("tools_called", []),
                },
            )
        )
        urutan += 1

        steps.append(
            _step(
                urutan,
                "finalize_candidates",
                {"requested_top_n": 3},
                {"returned_top_n": len(candidates), "location_ids": [c.location_id for c in candidates]},
            )
        )
        return {"candidates": [c.model_dump() for c in candidates], "agent_steps": [s.model_dump() for s in steps]}

    # Fallback path: deterministic pipeline (used when API key missing / timeout / error)
    filtered = filter_locations(req)
    steps.append(
        _step(
            urutan,
            "filter_candidates",
            {
                "district_id": req.district.id if req.district else None,
                "budget_sewa_max": req.preferensi.budget_sewa_max,
                "jumlah_lokasi_input": len(req.locations),
                "invoked_by": "deterministic_fallback",
            },
            {
                "jumlah_lokasi_lolos": len(filtered),
                "location_ids": [l.id for l in filtered],
            },
        )
    )
    urutan += 1

    if not filtered:
        steps.append(
            _step(
                urutan,
                "finalize_candidates",
                {},
                {"message": "Tidak ada kandidat lokasi setelah filter"},
                status="error",
            )
        )
        return {"candidates": [], "agent_steps": [s.model_dump() for s in steps]}

    matrix = build_decision_matrix(req, filtered)
    steps.append(
        _step(
            urutan,
            "build_decision_matrix",
            {
                "category_id": req.category.id,
                "target_pasar": req.preferensi.target_pasar,
                "budget_sewa_max": req.preferensi.budget_sewa_max,
                "invoked_by": "deterministic_fallback",
            },
            {
                "criteria": matrix["criteria"],
                "attribute_types": matrix["attribute_types"],
                "rows": [
                    {
                        "location_id": r["location_id"],
                        "nama_jalan": r["nama_jalan"],
                        "alternatives": r["alternatives"],
                        "raw": r["raw"],
                    }
                    for r in matrix["rows"]
                ],
            },
        )
    )
    urutan += 1

    ahp_matrix = build_ahp_matrix(req.preferensi, req.catatan_revisi)
    ahp = compute_ahp_weights(ahp_matrix["matrix"], ahp_matrix["criteria_order"])
    steps.append(
        _step(
            urutan,
            "ahp_weighting",
            {
                "preferensi": req.preferensi.model_dump(),
                "catatan_revisi": req.catatan_revisi,
                "pairwise_matrix": ahp_matrix["matrix"],
                "criteria_order": ahp_matrix["criteria_order"],
                "invoked_by": "deterministic_fallback",
            },
            ahp,
            status="ok",
        )
    )
    urutan += 1

    topsis = run_topsis(matrix, ahp["weights"])
    top_rows = topsis["ranking"][:3]
    steps.append(
        _step(
            urutan,
            "topsis_ranking",
            {
                "weights": ahp["weights"],
                "criteria": matrix["criteria"],
                "attribute_types": matrix["attribute_types"],
                "invoked_by": "deterministic_fallback",
            },
            {
                "top_3": top_rows,
                "ideal_best": topsis["ideal_best"],
                "ideal_worst": topsis["ideal_worst"],
            },
        )
    )
    urutan += 1

    candidates = _build_candidates_from_results(matrix, ahp_matrix, ahp, topsis, req)
    gemini_reasons, gemini_meta = compose_candidate_reasons(
        candidates=[c.model_dump() for c in candidates],
        ahp_weights=ahp["weights"],
        preferensi=req.preferensi.model_dump(),
        catatan_revisi=req.catatan_revisi,
    )
    if gemini_meta["llm_used"]:
        candidates = _apply_reasons(candidates, gemini_reasons, req.catatan_revisi)
    else:
        gemini_meta = {**gemini_meta, "reason": agent_meta.get("reason") or gemini_meta.get("reason")}

    steps.append(
        _step(
            urutan,
            "compose_reasoning",
            {
                "top_location_ids": [c.location_id for c in candidates],
                "catatan_revisi": req.catatan_revisi,
                **gemini_meta,
                "system_prompt_preview": SYSTEM_PROMPT.strip()[:160],
            },
            {
                "jumlah_kandidat": len(candidates),
                "reasons_generated": True,
                "mode": "gemini_reasoning" if gemini_meta["llm_used"] else "template_deterministik",
            },
        )
    )
    urutan += 1

    steps.append(
        _step(
            urutan,
            "finalize_candidates",
            {"requested_top_n": 3},
            {"returned_top_n": len(candidates), "location_ids": [c.location_id for c in candidates]},
        )
    )

    return {"candidates": [c.model_dump() for c in candidates], "agent_steps": [s.model_dump() for s in steps]}


def analyze_capital(req) -> dict[str, Any]:
    steps: list[AgentStepOut] = []
    steps.append(
        _step(
            1,
            "load_capital_context",
            {
                "category": req.category.model_dump(),
                "location": req.location.model_dump(),
                "modal_user": req.modal_user,
                "harga_jual": req.harga_jual,
                "porsi_per_hari": req.porsi_per_hari,
                "jumlah_template": len(req.cost_templates),
            },
            {"message": "Konteks perencanaan modal diterima"},
        )
    )

    result = build_capital_plan(req)
    steps.append(
        _step(
            2,
            "build_capital_plan",
            {
                "hari_jual_per_bulan": req.hari_jual_per_bulan,
                "target_margin": req.target_margin,
            },
            {
                "summary": result.get("summary"),
                "warning_count": len(result.get("warning", [])),
                "item_count": len(result.get("items", [])),
            },
        )
    )
    steps.append(
        _step(
            3,
            "finalize_capital_plan",
            {},
            {"status": "ok"},
        )
    )
    result["agent_steps"] = [s.model_dump() for s in steps]
    return result
