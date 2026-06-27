from datetime import datetime

from agent.Planner.daily_planner import create_daily_plan
from agent.Tasks.task_generator import generate_tasks


class FarmCopilot:

    def build(self, brain_output):

        planner = create_daily_plan(brain_output)

        task_output = generate_tasks(planner)

        actions = planner.get("actions", [])

        urgent = actions[0] if actions else None

        summary = self.create_summary(actions)

        return {

            "date": datetime.now().strftime(
                "%d %B %Y"
            ),

            "urgent_farm": planner.get(
                "urgent_farm"
            ),

            "urgent_crop": planner.get(
                "urgent_crop"
            ),

            "summary": summary,

            "urgent_action": urgent,

            "tasks": task_output["tasks"],
        }

    def create_summary(self, actions):

        if not actions:
            return "No urgent farm activities today."

        action = actions[0]

        weather = action.get(
            "weather",
            {},
        )

        stage = action.get(
            "stage_guidance"
        )

        pieces = []

        pieces.append(
            f"Today's priority is to {action['title'].lower()} your {action['crop']}."
        )

        if stage:
            pieces.append(
                f"You are currently in the {stage['stage']} stage."
            )

        if weather.get("temperature") is not None:
            pieces.append(
                f"Temperature is {weather['temperature']}°C."
            )

        if weather.get("chance_of_rain") is not None:
            pieces.append(
                f"Rain chance is {weather['chance_of_rain']}%."
            )

        if action.get("market_price"):
            pieces.append(
                f"Market price is KSh {action['market_price']}/kg."
            )

        if action.get("top_advisory"):
            pieces.append(
                f"Knowledge base recommends: {action['top_advisory']['title']}."
            )

        return " ".join(pieces)


def build_copilot(brain_output):
    return FarmCopilot().build(brain_output)