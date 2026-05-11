FROM python:3.13-slim AS base
WORKDIR /app
RUN pip install --no-cache-dir uv

FROM base AS deps
COPY services/ingest/pyproject.toml ./services/ingest/
RUN cd services/ingest && uv pip compile pyproject.toml -o requirements.txt && uv pip install --system --no-cache -r requirements.txt

FROM base AS runner
COPY --from=deps /usr/local/lib/python3.13/site-packages /usr/local/lib/python3.13/site-packages
COPY --from=deps /usr/local/bin /usr/local/bin
COPY infra/catalogs /app/infra/catalogs
COPY services/ingest /app/services/ingest
WORKDIR /app/services/ingest
RUN useradd --system --uid 1001 ingest
USER ingest
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
