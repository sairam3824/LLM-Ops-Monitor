from fastapi import FastAPI

from llmops_monitor import LLMOpsClient


client = LLMOpsClient(
    base_url="http://127.0.0.1:8000",
    api_key="llmops_demo_local_secret",
    org_id="00000000-0000-0000-0000-000000000001",
    project_id="00000000-0000-0000-0000-000000000101",
    environment_id="00000000-0000-0000-0000-000000000201",
    deployment_id="00000000-0000-0000-0000-000000000301",
    project_name="Support Copilot",
    environment_name="Production",
    deployment_name="support-prod-primary",
)

app = FastAPI()


@app.get("/answer")
@client.monitor(route="/fastapi/answer", provider="openai", model="gpt-4o-mini")
async def answer(prompt: str):
    return f"Answering: {prompt}"

