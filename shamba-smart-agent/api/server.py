from api.assistant_api import router as assistant_router

app.include_router(
    assistant_router,
    prefix="/api",
    tags=["Assistant"],
)