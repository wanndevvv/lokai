from __future__ import annotations

import json
import os
from typing import Any

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()


DEFAULT_MODEL = "gemini-3.5-flash-lite"


def compose_candidate_reasons(
    candidates: list[dict[str, Any]],
    ahp_weights: dict[str, float],
    preferensi: dict[str, Any],
    catatan_revisi: str | None,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """Use Gemini only to compose explanations; AHP/TOPSIS values stay authoritative."""
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL", DEFAULT_MODEL)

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

        parsed = json.loads(response.text or "[]")
        if not isinstance(parsed, list):
            raise ValueError("Respons Gemini bukan array JSON")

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

        if len(seen) != len(allowed_locations):
            raise ValueError("Gemini tidak mengembalikan semua lokasi kandidat yang sah")

        return accepted, {"llm_used": True, "provider": "gemini", "model": model}
    except Exception as exc:
        return [], {
            "llm_used": False,
            "provider": "gemini",
            "model": model,
            "reason": f"Fallback deterministik digunakan: {type(exc).__name__}",
        }
