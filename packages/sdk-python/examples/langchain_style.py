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


class WrappedChain:
    def __init__(self, model_name: str):
        self.model_name = model_name

    def invoke(self, prompt: str):
        with client.trace("langchain.invoke", framework="langchain") as span:
            response = f"Generated answer for: {prompt}"
            span.log(
                provider="openai",
                model=self.model_name,
                prompt_text=prompt,
                response_text=response,
                input_tokens=210,
                output_tokens=134,
                retrieval_events=[],
            )
            return response

