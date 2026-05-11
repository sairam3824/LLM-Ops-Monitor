import { describe, expect, it } from 'vitest';

import { WINDOW_TO_MINUTES, metricDefinitions } from './metrics';

describe('metric definitions', () => {
  it('maps standard windows', () => {
    expect(WINDOW_TO_MINUTES['1h']).toBe(60);
  });

  it('contains hallucination metric', () => {
    expect(metricDefinitions.hallucinationRate.label).toContain('hallucination');
  });
});

