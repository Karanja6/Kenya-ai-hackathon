import os
import time
from openai import OpenAI


class FeatherlessLLM:
    def __init__(self):
        self.client = OpenAI(
            api_key=os.getenv("FEATHERLESS_API_KEY"),
            base_url=os.getenv("FEATHERLESS_BASE_URL"),
        )

        self.model = os.getenv(
            "FEATHERLESS_MODEL",
            "meta-llama/Llama-3-8B-Instruct"
        )

        self.max_retries = 3
        self.timeout = 30

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        last_error = None

        for attempt in range(self.max_retries):
            try:
                response = self.client.chat.completions.create(
                    model=self.model,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    temperature=0.2,
                    max_tokens=1200,
                    timeout=self.timeout,
                )

                return response.choices[0].message.content

            except Exception as e:
                last_error = e
                time.sleep(2 ** attempt)

        return f"[LLM ERROR] {str(last_error)}"