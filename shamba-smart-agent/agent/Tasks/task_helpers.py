import uuid

from datetime import datetime


def generate_task_id():

    return str(uuid.uuid4())


def priority_label(score):

    if score >= 90:
        return "HIGH"

    if score >= 70:
        return "MEDIUM"

    return "LOW"


def today():

    return datetime.now().strftime("%Y-%m-%d")