from datetime import datetime


def _get_time_slot(task):
    """
    Assign the best time slot for a task.
    """

    action = task.get("action_code", "")
    weather = task.get("weather", {})

    temperature = weather.get("temperature") or 25
    chance_of_rain = weather.get("chance_of_rain") or 0

    # Irrigation
    if action == "irrigate":

        if chance_of_rain >= 70:
            return "Postpone"

        return "06:00 - 08:00"

    # Spraying
    if action == "spray":

        if temperature >= 30:
            return "16:30 - 18:00"

        return "07:00 - 09:00"

    # Fertilizer
    if action.startswith("fertilize"):

        if chance_of_rain > 60:
            return "Tomorrow"

        return "08:00 - 10:00"

    # Weeding
    if action == "weed":
        return "08:00 - 11:00"

    # Harvest
    if action == "harvest":
        return "07:00 - 12:00"

    # Scouting
    if action == "inspect":
        return "09:00 - 10:00"

    # General
    return "Anytime"


def _sort_key(task):
    """
    Sort by priority then schedule.
    """

    priority = task.get("priority_score", 0)

    return -priority


def schedule_tasks(task_output):
    """
    Schedule tasks for the day.

    Input:
        generate_tasks(...)

    Output:
        {
            urgent_farm,
            urgent_crop,
            schedule
        }
    """

    tasks = task_output.get(
        "tasks",
        []
    )

    tasks = sorted(
        tasks,
        key=_sort_key,
    )

    schedule = []

    for order, task in enumerate(tasks, start=1):

        scheduled = task.copy()

        scheduled["order"] = order

        scheduled["time_slot"] = _get_time_slot(
            scheduled
        )

        scheduled["scheduled_date"] = datetime.now().strftime(
            "%Y-%m-%d"
        )

        schedule.append(
            scheduled
        )

    return {
        "urgent_farm": task_output.get(
            "urgent_farm"
        ),

        "urgent_crop": task_output.get(
            "urgent_crop"
        ),

        "schedule": schedule,
    }