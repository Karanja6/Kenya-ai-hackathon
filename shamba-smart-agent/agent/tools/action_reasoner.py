def get_action_reason(action_code: str, issues: list[str]) -> str:
    """
    Attempts to determine which issue triggered
    the recommended action.
    """

    issues = issues or []

    mapping = {
        "irrigate": ["water"],
        "fertilize_n": ["nitrogen", "nutrient"],
        "fertilize_p": ["phosphorus", "phosph"],
        "fertilize_k": ["potassium"],
        "weed": ["weed"],
        "spray": [
            "disease",
            "fung",
            "pest",
            "blight",
            "rust",
            "mildew",
        ],
    }

    keywords = mapping.get(action_code, [])

    for issue in issues:
        issue_lower = issue.lower()

        if any(keyword in issue_lower for keyword in keywords):
            return issue

    return issues[0] if issues else "General recommendation"

