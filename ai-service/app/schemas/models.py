from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class CategoryIn(BaseModel):
    id: int
    nama: str
    kelompok: Optional[str] = None


class DistrictIn(BaseModel):
    id: int
    nama_kecamatan: str


class PreferensiIn(BaseModel):
    target_pasar: Literal["kampus", "sekolah", "kantor", "campuran"] = "campuran"
    budget_sewa_max: Optional[int] = Field(default=None, ge=0)
    prioritas: Literal["seimbang", "ramai", "target_pasar", "minim_persaingan", "hemat_sewa"] = "seimbang"
    min_sewa_bulan: Optional[int] = Field(default=None, ge=0)


class BusinessIn(BaseModel):
    id: Optional[int] = None
    category_id: int
    nama: Optional[str] = None


class LocationIn(BaseModel):
    id: int
    district_id: Optional[int] = None
    nama_jalan: str
    latitude: float
    longitude: float
    tingkat_keramaian: int = Field(ge=1, le=5)
    dekat_kampus: bool = False
    dekat_sekolah: bool = False
    dekat_kantor: bool = False
    sewa_per_bulan: int = Field(ge=0)
    min_sewa_bulan: int = Field(default=1, ge=0)
    businesses: list[BusinessIn] = Field(default_factory=list)


class AnalyzeRequest(BaseModel):
    category: CategoryIn
    district: Optional[DistrictIn] = None
    preferensi: PreferensiIn = Field(default_factory=PreferensiIn)
    catatan_revisi: Optional[str] = None
    locations: list[LocationIn] = Field(default_factory=list)


class AgentStepOut(BaseModel):
    urutan: int
    nama_tool: str
    input: dict[str, Any]
    output: dict[str, Any]
    status: Literal["ok", "error", "skipped"] = "ok"
    created_at: str


class CandidateOut(BaseModel):
    location_id: int
    peringkat: int
    skor_total: float
    rincian_skor: dict[str, Any]
    alasan: str
    dipilih: bool = False


class AnalyzeResponse(BaseModel):
    candidates: list[CandidateOut]
    agent_steps: list[AgentStepOut]


# ---------- Capital plan (fitur lanjutan) ----------

class CostTemplateIn(BaseModel):
    id: Optional[int] = None
    category_id: Optional[int] = None
    nama_pos: str
    tipe: Literal["awal", "bulanan"]
    jumlah: int = Field(ge=0)


class LocationBriefIn(BaseModel):
    id: int
    nama_jalan: Optional[str] = None
    sewa_per_bulan: int = Field(ge=0)
    min_sewa_bulan: int = Field(default=1, ge=0)


class CapitalPlanRequest(BaseModel):
    category: CategoryIn
    location: LocationBriefIn
    modal_user: int = Field(ge=0)
    harga_jual: int = Field(gt=0)
    porsi_per_hari: int = Field(gt=0)
    cost_templates: list[CostTemplateIn] = Field(default_factory=list)
    hari_jual_per_bulan: int = Field(default=26, ge=1, le=31)
    target_margin: float = Field(default=0.4, ge=0.05, le=0.95)


class CapitalItemOut(BaseModel):
    nama_pos: str
    tipe: Literal["awal", "bulanan"]
    jumlah: int
    sumber: Literal["template", "lokasi", "user", "agen"]


class CapitalPlanResponse(BaseModel):
    items: list[CapitalItemOut]
    warning: list[str]
    biaya_per_porsi: int
    hari_jual_per_bulan: int
    catatan_agen: str
    agent_steps: list[AgentStepOut] = Field(default_factory=list)
