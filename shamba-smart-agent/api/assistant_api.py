from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from agent.services.assistant_service import AssistantService

router = APIRouter()

service = AssistantService()


class AssistantRequest(BaseModel):
    farmer_id: int
    message: str


@router.post("/assistant")
async def assistant(request: AssistantRequest):
    try:
        print("=" * 60)
        print("🐍 PYTHON ASSISTANT CALLED")
        print("Farmer:", request.farmer_id)
        print("Message:", request.message)
        print("=" * 60)

        result = service.chat(
            farmer_id=request.farmer_id,
            message=request.message,
        )

        return result

    except Exception as e:
        print("=" * 60)
        print("Assistant API Error")
        print(e)
        print("=" * 60)

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.get("/assistant/health")
async def assistant_health():
    return {
        "status": "healthy",
        "service": "assistant",
    }