from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
import os

load_dotenv()



llm = ChatOpenAI(
    api_key=os.getenv("FEATHERLESS_API_KEY"),
    base_url=os.getenv(
        "FEATHERLESS_BASE_URL",
        "https://api.featherless.ai/v1"
    ),
    model="meta-llama/Meta-Llama-3.1-8B-Instruct"
)

from langchain.tools import tool



agent = llm.bind_tools([

])


