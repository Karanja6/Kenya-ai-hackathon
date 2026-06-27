"""
Intent Router

Determines what the farmer is asking
without using an LLM.
"""

from dataclasses import dataclass


@dataclass
class Intent:
    name: str
    confidence: float = 1.0


def detect_intent(message: str) -> Intent:
    """
    Detect the user's intent using simple
    keyword matching.
    """

    text = message.lower().strip()

    # ---------------------------------------
    # Greetings
    # ---------------------------------------

    if any(word in text for word in [
        "hello",
        "hi",
        "hey",
        "good morning",
        "good afternoon",
        "good evening",
    ]):
        return Intent("greeting")

    # ---------------------------------------
    # Today's Tasks
    # ---------------------------------------

    if any(word in text for word in [
        "today",
        "tasks",
        "task",
        "action",
        "actions",
        "do today",
        "plan today",
        "today's plan",
    ]):
        return Intent("today_actions")

    # ---------------------------------------
    # Urgent Crop
    # ---------------------------------------

    if any(word in text for word in [
        "urgent",
        "priority",
        "important",
        "critical",
        "highest priority",
    ]):
        return Intent("urgent_crop")

    # ---------------------------------------
    # Weather
    # ---------------------------------------

    if any(word in text for word in [
        "weather",
        "rain",
        "temperature",
        "forecast",
        "humidity",
        "wind",
    ]):
        return Intent("weather")

    # ---------------------------------------
    # Market
    # ---------------------------------------

    if any(word in text for word in [
        "market",
        "price",
        "prices",
        "sell",
        "buyer",
        "buyers",
        "marketing",
    ]):
        return Intent("market")

    # ---------------------------------------
    # Disease
    # ---------------------------------------

    if any(word in text for word in [
        "disease",
        "diseases",
        "pest",
        "pests",
        "fungus",
        "fungi",
        "blight",
        "rust",
        "mildew",
        "infection",
    ]):
        return Intent("disease")

    # ---------------------------------------
    # Crop History / Memory
    # ---------------------------------------

    if any(word in text for word in [
        "history",
        "previous",
        "last season",
        "before",
        "past",
        "memory",
        "remember",
        "last crop",
    ]):
        return Intent("history")

    # ---------------------------------------
    # Advisories
    # ---------------------------------------

    if any(word in text for word in [
        "advisory",
        "advisories",
        "recommendation",
        "recommendations",
        "advice",
    ]):
        return Intent("advisories")

    # ---------------------------------------
    # Crop Stage
    # ---------------------------------------

    if any(word in text for word in [
        "stage",
        "growth stage",
        "vegetative",
        "flowering",
        "fruiting",
        "maturity",
    ]):
        return Intent("stage_guidance")

    # ---------------------------------------
    # News
    # ---------------------------------------

    if any(word in text for word in [
        "news",
        "latest",
        "update",
        "updates",
    ]):
        return Intent("news")

    # ---------------------------------------
    # Explain Action
    # ---------------------------------------

    if any(word in text for word in [
        "why",
        "reason",
        "explain",
        "because",
    ]):
        return Intent("explain_action")

    # ---------------------------------------
    # Default
    # ---------------------------------------

    return Intent("general")