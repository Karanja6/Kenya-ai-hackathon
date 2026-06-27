from agent.copilot.prompt_builder import build_prompt


class AssistantEngine:

    def __init__(self, llm):

        self.llm = llm

    def chat(
        self,
        message,
        context,
    ):

        system_prompt, user_prompt = build_prompt(
            context
        )

        return self.llm.generate(

            system_prompt=system_prompt,

            user_prompt=user_prompt,

        )