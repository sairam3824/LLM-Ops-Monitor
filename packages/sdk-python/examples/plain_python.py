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

client.monitor_llm_call(
    route="/chat/support",
    provider="openai",
    model="gpt-4o-mini",
    prompt_text="Summarize the refund policy",
    response_text="Annual plans allow 30-day refunds.",
    input_tokens=240,
    output_tokens=88,
    latency_ms=812,
)

