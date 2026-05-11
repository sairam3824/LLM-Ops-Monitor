export const DEMO_ORG_ID = '00000000-0000-0000-0000-000000000001';

export const fallbackMetadata = {
  projects: [
    {
      id: '00000000-0000-0000-0000-000000000101',
      name: 'Support Copilot',
      slug: 'support-copilot',
      description: 'Customer support assistant',
    },
    {
      id: '00000000-0000-0000-0000-000000000102',
      name: 'RAG Search',
      slug: 'rag-search',
      description: 'Document-grounded search assistant',
    },
  ],
  environments: [
    {
      id: '00000000-0000-0000-0000-000000000201',
      project_id: '00000000-0000-0000-0000-000000000101',
      name: 'Production',
      slug: 'prod',
    },
    {
      id: '00000000-0000-0000-0000-000000000202',
      project_id: '00000000-0000-0000-0000-000000000101',
      name: 'Staging',
      slug: 'staging',
    },
    {
      id: '00000000-0000-0000-0000-000000000203',
      project_id: '00000000-0000-0000-0000-000000000102',
      name: 'Production',
      slug: 'prod',
    },
  ],
  deployments: [
    {
      id: '00000000-0000-0000-0000-000000000301',
      project_id: '00000000-0000-0000-0000-000000000101',
      environment_id: '00000000-0000-0000-0000-000000000201',
      name: 'support-prod-primary',
      provider: 'openai',
      model: 'gpt-4o-mini',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      is_active: true,
    },
    {
      id: '00000000-0000-0000-0000-000000000302',
      project_id: '00000000-0000-0000-0000-000000000101',
      environment_id: '00000000-0000-0000-0000-000000000202',
      name: 'support-staging',
      provider: 'anthropic',
      model: 'claude-3.5-sonnet',
      endpoint: 'https://api.anthropic.com/v1/messages',
      is_active: true,
    },
    {
      id: '00000000-0000-0000-0000-000000000303',
      project_id: '00000000-0000-0000-0000-000000000102',
      environment_id: '00000000-0000-0000-0000-000000000203',
      name: 'rag-prod',
      provider: 'google',
      model: 'gemini-2.0-flash',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
      is_active: true,
    },
  ],
  apiKeys: [
    {
      id: '00000000-0000-0000-0000-000000000401',
      label: 'Sample Ingestion Key',
      key_prefix: 'llmops_demo',
      scopes: ['ingest:write', 'feedback:write'],
      is_active: true,
      last_used_at: null,
      created_at: new Date().toISOString(),
    },
  ],
  evaluatorConfigs: [
    {
      id: '00000000-0000-0000-0000-000000000601',
      project_id: '00000000-0000-0000-0000-000000000101',
      deployment_id: '00000000-0000-0000-0000-000000000301',
      name: 'hallucination-default',
      evaluator_type: 'hallucination',
      is_enabled: true,
      config: { use_openrouter: true, citation_threshold: 0.65 },
      created_at: new Date().toISOString(),
    },
  ],
};

export const emptyDashboardData = {
  overview: {
    requests: 0,
    rpm: 0,
    total_tokens: 0,
    input_tokens: 0,
    output_tokens: 0,
    avg_cost: 0,
    total_cost: 0,
    error_rate: 0,
    p50: 0,
    p95: 0,
    p99: 0,
    hallucination_rate: 0,
  },
  timeseries: [],
  modelDistribution: [],
  environmentBreakdown: [],
  topFailingDeployments: [],
  topExpensiveDeployments: [],
  anomaly: null,
};

export const fallbackPromptTemplates = [
  {
    id: '00000000-0000-0000-0000-000000000501',
    template_key: 'support_answer',
    version: 'v12',
    content: 'You are a support agent. Answer clearly, cite policy when available, and escalate billing edge cases.',
    created_at: new Date().toISOString(),
  },
  {
    id: '00000000-0000-0000-0000-000000000502',
    template_key: 'rag_grounded_answer',
    version: 'v7',
    content: 'You are a grounded assistant. Only answer using retrieved context and cite the source ids.',
    created_at: new Date().toISOString(),
  },
];

export const fallbackAlertRules = [
  {
    id: '00000000-0000-0000-0000-000000000701',
    name: 'Latency regression',
    metric: 'latency_p95',
    condition: 'gt',
    threshold: 2500,
    window_minutes: 5,
    status: 'active',
  },
];

export const fallbackAlertEvents = [
  {
    id: '00000000-0000-0000-0000-000000000801',
    title: 'No live alert events yet',
    body: 'Alert delivery will appear here once ingest traffic and scans are active.',
    status: 'resolved',
  },
];

