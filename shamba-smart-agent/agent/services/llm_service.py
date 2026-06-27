"""
LLM Service

Uses Featherless AI through LangChain.
"""

import os

from langchain_openai import ChatOpenAI
from langchain_core.messages import (
    SystemMessage,
    HumanMessage,
)


class LLMService:

    def __init__(self):

        self.llm = ChatOpenAI(
            model=os.getenv("FEATHERLESS_MODEL"),
            api_key=os.getenv("FEATHERLESS_API_KEY"),
            base_url="https://api.featherless.ai/v1",
            temperature=0.2,
        )

    def chat(
        self,
        system_prompt: str,
        user_prompt: str,
    ) -> str:

        response = self.llm.invoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ]
        )

        return response.content