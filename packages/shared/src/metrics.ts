export const metricDefinitions = {
  requestsPerMinute: {
    id: 'requests_per_minute',
    label: 'Requests / minute',
    description: 'Count of requests bucketed to the current minute.',
  },
  tokenUsage: {
    id: 'token_usage',
    label: 'Token usage',
    description: 'Total input, output, and combined tokens.',
  },
  latency: {
    id: 'latency',
    label: 'Latency',
    description: 'Latency percentiles over selected time window.',
  },
  errorRate: {
    id: 'error_rate',
    label: 'Error rate',
    description: 'Failed requests divided by total requests.',
  },
  costBurn: {
    id: 'cost_burn',
    label: 'Cost burn',
    description: 'Estimated spend over time using cost catalog.',
  },
  hallucinationRate: {
    id: 'hallucination_rate',
    label: 'Estimated hallucination rate',
    description: 'Evaluator-derived label rate over selected requests.',
  },
  promptDrift: {
    id: 'prompt_drift',
    label: 'Prompt drift',
    description: 'Change in prompt fingerprint distribution over time.',
  },
} as const;

export const WINDOW_TO_MINUTES: Record<'15m' | '1h' | '6h' | '24h' | '7d', number> = {
  '15m': 15,
  '1h': 60,
  '6h': 360,
  '24h': 1440,
  '7d': 10080,
};

