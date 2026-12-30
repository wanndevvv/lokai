from __future__ import annotations

import json
import os
import time
from typing import Any

from dotenv import load_dotenv
from google import genai
from google.genai import types

from app.agent.tools import (
    build_ahp_matrix,
    build_decision_matrix,
    compute_ahp_weights,
    filter_locations,
    run_topsis,
)
from app.schemas.models import AnalyzeRequest

load_dotenv()

DEFAULT_MODEL = "gemini-3.5-flash-lite"
MAX_TOOL_TURNS = 6
VALID_PRIORITAS = {"seimbang", "ramai", "target_pasar", "minim_persaingan", "hemat_sewa"}
VALID_TARGETS = {"kampus", "sekolah", "kantor", "campuran"}


def _get_gemini_config() -> tuple[str | None, str]:
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL") or DEFAULT_MODEL
    return api_key, model


def _build_agent_tools() -> types.Tool:
    return types.Tool(
        function_declarations=[
            types.FunctionDeclaration(
                name="filter_candidates",
                description=(
                    "Menyaring daftar lokasi di kecamatan terpilih berdasarkan batas sewa maksimal. "
                    "Panggil pertama kali sebelum menyusun matriks keputusan."
                ),
                parameters=types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "budget_sewa_max": types.Schema(
                            type=types.Type.INTEGER,
                            description="Batas maksimal sewa per bulan (Rupiah). Isi 0 atau kosongkan jika tidak dibatasi.",
                        ),
                    },
                ),
            ),
            types.FunctionDeclaration(
                name="build_decision_matrix",
                description=(
                    "Menyusun matriks keputusan lokasi (keramaian, target_pasar, persaingan kompetitor, sewa) "
                    "dari lokasi hasil filter_candidates."
                ),
                parameters=types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "target_pasar": types.Schema(
                            type=types.Type.STRING,
                            description="Target pasar utama: kampus, sekolah, kantor, atau campuran.",
                            enum=["kampus", "sekolah", "kantor", "campuran"],
                        ),
                    },
                    required=["target_pasar"],
                ),
            ),
            types.FunctionDeclaration(
                name="ahp_weighting",
                description=(
                    "Menghitung bobot kriteria dengan metode AHP. Gunakan prioritas yang paling sesuai "
                    "dengan preferensi awal dan tafsirkan catatan_revisi bahasa natural pengguna."
                ),
                parameters=types.Schema(
                    type=types.Type.OBJECT,
                    properties={
                        "prioritas": types.Schema(
                            type=types.Type.STRING,
                            description="Prioritas utama hasil penalaran dari preferensi dan catatan revisi.",
                            enum=["seimbang", "ramai", "target_pasar", "minim_persaingan", "hemat_sewa"],
                        ),
                        "penyesuaian_revisi": types.Schema(
                            type=types.Type.STRING,
                            description="Ringkasan singkat penyesuaian dari catatan revisi user (kosong jika tidak ada).",
                        ),
                    },
                    required=["prioritas"],
                ),
            ),
            types.FunctionDeclaration(
                name="topsis_ranking",
                description=(
                    "Menjalankan perankingan TOPSIS menggunakan decision matrix dan bobot AHP yang sudah dihitung, "
                    "lalu mengembalikan 3 kandidat lokasi terbaik."
                ),
                parameters=types.Schema(
                    type=types.Type.OBJECT,
                    properties={},
                ),
            ),
        ]
    )


def _extract_json_array(text: str | None) -> list[dict[str, Any]] | None:
    if not text:
        return None
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, list) else None
    except json.JSONDecodeError:
        start = cleaned.find("[")
        end = cleaned.rfind("]")
        if start != -1 and end != -1 and end > start:
            try:
                parsed = json.loads(cleaned[start : end + 1])
                return parsed if isinstance(parsed, list) else None
            except json.JSONDecodeError:
                return None
    return None


def _parse_reasons(
    parsed: list[dict[str, Any]] | None,
    allowed_locations: set[int],
) -> list[dict[str, Any]]:
    if not parsed:
        return []
    accepted: list[dict[str, Any]] = []
    seen: set[int] = set()
    for item in parsed:
        if not isinstance(item, dict):
            continue
        location_id = item.get("location_id")
        alasan = item.get("alasan")
        if isinstance(location_id, int) and location_id in allowed_locations and location_id not in seen:
            if isinstance(alasan, str) and alasan.strip():
                seen.add(location_id)
                accepted.append({"location_id": location_id, "alasan": alasan.strip()})
    return accepted if len(seen) == len(allowed_locations) else []


def run_gemini_tool_agent(req: AnalyzeRequest) -> tuple[dict[str, Any] | None, dict[str, Any]]:
    """
    Menjalankan agen Gemini dengan native function calling untuk memanggil tools
    analitik deterministik (filter, matriks keputusan, AHP, TOPSIS).
    Mengembalikan (result_dict, meta). Jika gagal, result_dict=None agar orchestrator
    otomatis fallback ke pipeline deterministik.
    """
    api_key, model = _get_gemini_config()
    if not api_key:
        return None, {
            "llm_used": False,
            "provider": "gemini",
            "model": model,
            "reason": "GEMINI_API_KEY belum disetel",
        }

    state: dict[str, Any] = {
        "filtered": None,
        "matrix": None,
        "ahp_matrix": None,
        "ahp": None,
        "topsis": None,
    }
    recorded_steps: list[dict[str, Any]] = []
    tools_called: list[str] = []

    def execute_tool(name: str, args: dict[str, Any]) -> dict[str, Any]:
        t0 = time.perf_counter()

        if name == "filter_candidates":
            raw_budget = args.get("budget_sewa_max")
            budget = int(raw_budget) if isinstance(raw_budget, (int, float)) and raw_budget > 0 else req.preferensi.budget_sewa_max
            effective_req = req.model_copy(
                update={"preferensi": req.preferensi.model_copy(update={"budget_sewa_max": budget})}
            )
            filtered = filter_locations(effective_req)
            state["filtered"] = filtered
            inp = {
                "district_id": req.district.id if req.district else None,
                "budget_sewa_max": budget,
                "jumlah_lokasi_input": len(req.locations),
                "invoked_by": "gemini_function_call",
            }
            out = {
                "jumlah_lokasi_lolos": len(filtered),
                "location_ids": [l.id for l in filtered],
                "duration_ms": round((time.perf_counter() - t0) * 1000),
            }
            recorded_steps.append({"nama_tool": name, "input": inp, "output": out, "status": "ok" if filtered else "error"})
            return {"jumlah_lokasi_lolos": len(filtered), "location_ids": [l.id for l in filtered]}

        if name == "build_decision_matrix":
            if state["filtered"] is None:
                state["filtered"] = filter_locations(req)
            raw_target = str(args.get("target_pasar") or req.preferensi.target_pasar).lower()
            target_pasar = raw_target if raw_target in VALID_TARGETS else req.preferensi.target_pasar
            effective_req = req.model_copy(
                update={"preferensi": req.preferensi.model_copy(update={"target_pasar": target_pasar})}
            )
            matrix = build_decision_matrix(effective_req, state["filtered"])
            state["matrix"] = matrix
            inp = {
                "category_id": req.category.id,
                "target_pasar": target_pasar,
                "budget_sewa_max": req.preferensi.budget_sewa_max,
                "invoked_by": "gemini_function_call",
            }
            out = {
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
                "duration_ms": round((time.perf_counter() - t0) * 1000),
            }
            recorded_steps.append({"nama_tool": name, "input": inp, "output": out, "status": "ok"})
            return {
                "criteria": matrix["criteria"],
                "jumlah_kandidat": len(matrix["rows"]),
                "ringkasan_lokasi": [
                    {
                        "location_id": r["location_id"],
                        "nama_jalan": r["nama_jalan"],
                        **r["raw"],
                    }
                    for r in matrix["rows"]
                ],
            }

        if name == "ahp_weighting":
            raw_prioritas = str(args.get("prioritas") or req.preferensi.prioritas).lower()
            prioritas = raw_prioritas if raw_prioritas in VALID_PRIORITAS else req.preferensi.prioritas
            revisi_hint = args.get("penyesuaian_revisi")
            revisi_text = str(revisi_hint).strip() if revisi_hint else req.catatan_revisi
            effective_pref = req.preferensi.model_copy(update={"prioritas": prioritas})
            ahp_matrix = build_ahp_matrix(effective_pref, revisi_text)
            ahp = compute_ahp_weights(ahp_matrix["matrix"], ahp_matrix["criteria_order"])
            state["ahp_matrix"] = ahp_matrix
            state["ahp"] = ahp
            inp = {
                "preferensi": effective_pref.model_dump(),
                "catatan_revisi": req.catatan_revisi,
                "penyesuaian_revisi": revisi_text,
                "pairwise_matrix": ahp_matrix["matrix"],
                "criteria_order": ahp_matrix["criteria_order"],
                "invoked_by": "gemini_function_call",
            }
            out = {**ahp, "duration_ms": round((time.perf_counter() - t0) * 1000)}
            recorded_steps.append({"nama_tool": name, "input": inp, "output": out, "status": "ok"})
            return ahp

        if name == "topsis_ranking":
            if state["matrix"] is None:
                if state["filtered"] is None:
                    state["filtered"] = filter_locations(req)
                state["matrix"] = build_decision_matrix(req, state["filtered"])
            if state["ahp"] is None:
                state["ahp_matrix"] = build_ahp_matrix(req.preferensi, req.catatan_revisi)
                state["ahp"] = compute_ahp_weights(state["ahp_matrix"]["matrix"], state["ahp_matrix"]["criteria_order"])
            topsis = run_topsis(state["matrix"], state["ahp"]["weights"])
            state["topsis"] = topsis
            top_3 = topsis["ranking"][:3]
            row_map = {r["location_id"]: r for r in state["matrix"]["rows"]}
            inp = {
                "weights": state["ahp"]["weights"],
                "criteria": state["matrix"]["criteria"],
                "attribute_types": state["matrix"]["attribute_types"],
                "invoked_by": "gemini_function_call",
            }
            out = {
                "top_3": top_3,
                "ideal_best": topsis["ideal_best"],
                "ideal_worst": topsis["ideal_worst"],
                "duration_ms": round((time.perf_counter() - t0) * 1000),
            }
            recorded_steps.append({"nama_tool": name, "input": inp, "output": out, "status": "ok"})
            return {
                "top_3": [
                    {
                        **item,
                        "nama_jalan": row_map[item["location_id"]]["nama_jalan"],
                        "raw": row_map[item["location_id"]]["raw"],
                    }
                    for item in top_3
                    if item["location_id"] in row_map
                ]
            }

        return {"error": f"Tool tidak dikenal: {name}"}

    system_instruction = (
        "Kamu adalah LOKAI Agent, agen pemilihan lokasi usaha F&B di Kota Medan. "
        "Kamu WAJIB memanggil tools secara berurutan untuk menghasilkan keputusan berbasis data: "
        "1) filter_candidates, 2) build_decision_matrix, 3) ahp_weighting (tafsirkan catatan_revisi user secara natural "
        "ke parameter prioritas), 4) topsis_ranking. "
        "Jangan mengarang angka atau lokasi. Setelah menerima hasil topsis_ranking, "
        "balas HANYA dengan JSON array berisi alasan bisnis singkat dalam Bahasa Indonesia "
        "untuk setiap kandidat top_3 dengan format: "
        '[{"location_id": 123, "alasan": "..."}].'
    )

    user_prompt = json.dumps(
        {
            "category": req.category.model_dump(),
            "district": req.district.model_dump() if req.district else None,
            "preferensi": req.preferensi.model_dump(),
            "catatan_revisi": req.catatan_revisi,
            "jumlah_lokasi_input": len(req.locations),
        },
        ensure_ascii=False,
    )

    try:
        client = genai.Client(api_key=api_key)
        tools = [_build_agent_tools()]
        contents: list[types.Content] = [
            types.Content(role="user", parts=[types.Part.from_text(text=user_prompt)])
        ]
        config = types.GenerateContentConfig(
            system_instruction=system_instruction,
            tools=tools,
            temperature=0.2,
            max_output_tokens=900,
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )

        final_text: str | None = None
        for _ in range(MAX_TOOL_TURNS):
            response = client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )

            function_calls = getattr(response, "function_calls", None) or []
            candidate_content = (
                response.candidates[0].content
                if getattr(response, "candidates", None)
                else None
            )

            if not function_calls:
                final_text = response.text
                break

            if candidate_content is not None:
                contents.append(candidate_content)

            response_parts: list[types.Part] = []
            for fc in function_calls:
                tool_name = fc.name or ""
                tool_args = dict(fc.args or {})
                tools_called.append(tool_name)
                result_payload = execute_tool(tool_name, tool_args)
                response_parts.append(
                    types.Part.from_function_response(
                        name=tool_name,
                        response=result_payload,
                    )
                )

                # Stop early if filter yielded 0 candidates
                if tool_name == "filter_candidates" and result_payload.get("jumlah_lokasi_lolos", 0) == 0:
                    return {
                        "filtered": [],
                        "matrix": None,
                        "ahp_matrix": None,
                        "ahp": None,
                        "topsis": None,
                        "reasons": [],
                        "steps": recorded_steps,
                    }, {
                        "llm_used": True,
                        "provider": "gemini",
                        "model": model,
                        "tools_called": tools_called,
                        "mode": "gemini_tool_calling",
                    }

            contents.append(types.Content(role="user", parts=response_parts))

        if state["topsis"] is None or state["matrix"] is None or state["ahp"] is None or state["ahp_matrix"] is None:
            raise ValueError("Gemini tidak menyelesaikan seluruh tahapan tool calling hingga topsis_ranking")

        top_ids = {item["location_id"] for item in state["topsis"]["ranking"][:3]}
        reasons = _parse_reasons(_extract_json_array(final_text), top_ids)

        return {
            **state,
            "reasons": reasons,
            "steps": recorded_steps,
        }, {
            "llm_used": True,
            "provider": "gemini",
            "model": model,
            "tools_called": tools_called,
            "mode": "gemini_tool_calling",
            "reasons_from_agent": bool(reasons),
        }
    except Exception as exc:
        return None, {
            "llm_used": False,
            "provider": "gemini",
            "model": model,
            "tools_called": tools_called,
            "reason": f"Fallback deterministik digunakan: {type(exc).__name__}",
        }


def compose_candidate_reasons(
    candidates: list[dict[str, Any]],
    ahp_weights: dict[str, float],
    preferensi: dict[str, Any],
    catatan_revisi: str | None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Use Gemini only to compose explanations; AHP/TOPSIS values stay authoritative."""
    api_key, model = _get_gemini_config()

    if not api_key:
        return [], {"llm_used": False, "provider": "gemini", "model": model, "reason": "GEMINI_API_KEY belum disetel"}

    allowed_locations = {int(candidate["location_id"]): candidate for candidate in candidates}
    payload = {
        "preferensi": preferensi,
        "catatan_revisi": catatan_revisi,
        "ahp_weights": ahp_weights,
        "candidates": [
            {
                "location_id": candidate["location_id"],
                "peringkat": candidate["peringkat"],
                "skor_total": candidate["skor_total"],
                "rincian_skor": candidate["rincian_skor"],
            }
            for candidate in candidates
        ],
    }

    prompt = (
        "Susun alasan rekomendasi untuk setiap kandidat di payload JSON berikut. "
        "Gunakan hanya data dan angka yang tersedia. Jangan mengubah skor, peringkat, atau location_id. "
        "Fokus pada trade-off keramaian, target pasar, persaingan, dan sewa dalam Bahasa Indonesia. "
        "Balas sebagai array JSON dengan tepat satu objek untuk setiap location_id: "
        '{"location_id": 0, "alasan": "..."}.\n\n' + json.dumps(payload, ensure_ascii=False)
    )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=(
                    "Kamu adalah LOKAI Agent. Jangan mengarang angka atau lokasi. "
                    "Alasan harus singkat, praktis, dan hanya menjelaskan hasil AHP/TOPSIS yang diberikan."
                ),
                temperature=0.2,
                max_output_tokens=700,
                response_mime_type="application/json",
                response_json_schema={
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "location_id": {"type": "integer"},
                            "alasan": {"type": "string"},
                        },
                        "required": ["location_id", "alasan"],
                        "additionalProperties": False,
                    },
                },
            ),
        )

        accepted = _parse_reasons(_extract_json_array(response.text), set(allowed_locations.keys()))
        if not accepted:
            raise ValueError("Gemini tidak mengembalikan semua lokasi kandidat yang sah")

        return accepted, {"llm_used": True, "provider": "gemini", "model": model}
    except Exception as exc:
        return [], {
            "llm_used": False,
            "provider": "gemini",
            "model": model,
            "reason": f"Fallback deterministik digunakan: {type(exc).__name__}",
        }
