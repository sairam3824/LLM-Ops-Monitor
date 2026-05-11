from llmops_monitor import LLMOpsClient


client = LLMOpsClient(
    base_url="http://127.0.0.1:8000",
    api_key="llmops_demo_local_secret",
    org_id="00000000-0000-0000-0000-000000000001",
    project_id="00000000-0000-0000-0000-000000000102",
    environment_id="00000000-0000-0000-0000-000000000203",
    deployment_id="00000000-0000-0000-0000-000000000303",
    project_name="RAG Search",
    environment_name="Production",
    deployment_name="rag-prod",
)

with client.trace("rag.answer", pattern="rag") as trace:
    trace.log(
        provider="google",
        model="gemini-2.0-flash",
        prompt_text="Can I get a refund on an annual plan?",
        response_text="Annual plans allow 30-day refunds. Source: doc-241",
        input_tokens=380,
        output_tokens=123,
        retrieval_events=[
            {
                "retrievalId": "ret-1",
                "sourceId": "doc-241",
                "score": 0.91,
                "chunkText": "Annual plans allow 30-day refunds.",
                "metadata": {"collection": "policy"},
            }
        ],
    )

