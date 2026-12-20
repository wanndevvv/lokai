from fastapi import FastAPI

app = FastAPI(title="LOKAI AI Service", version="0.1.0")


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "lokai-ai-service"}
