from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.assistant_api import router as assistant_router
from api.planner_api import router as planner_router

app = FastAPI(
    title="Shamba Smart Assistant",
    version="1.0.0",
)

# ---------------------------------------
# Middleware
# ---------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------
# API Routers
# ---------------------------------------

app.include_router(assistant_router)
app.include_router(planner_router)

# ---------------------------------------
# Health Check
# ---------------------------------------

@app.get("/")
def root():
    return {
        "status": "running",
        "service": "assistant",
    }