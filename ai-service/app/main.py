from fastapi import FastAPI

from app.agent.orchestrator import analyze_capital, analyze_locations
from app.schemas.models import AnalyzeRequest, AnalyzeResponse, CapitalPlanRequest, CapitalPlanResponse

app = FastAPI(title="LOKAI AI Service", version="0.2.0")


@app.get("/")
def root():
    return {
        "service": "lokai-ai-service",
        "status": "ok",
        "endpoints": ["GET /health", "POST /agent/analyze", "POST /agent/capital-plan", "GET /docs"],
    }


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "lokai-ai-service"}


@app.post("/agent/analyze", response_model=AnalyzeResponse)
def analyze(request: AnalyzeRequest):
    result = analyze_locations(request)
    return result


@app.post("/agent/capital-plan", response_model=CapitalPlanResponse)
def capital_plan(request: CapitalPlanRequest):
    result = analyze_capital(request)
    # response_model excludes agent_steps (internal trace) but backend can still log/ignore
    return {
        "items": result["items"],
        "warning": result["warning"],
        "biaya_per_porsi": result["biaya_per_porsi"],
        "hari_jual_per_bulan": result["hari_jual_per_bulan"],
        "catatan_agen": result["catatan_agen"],
    }
