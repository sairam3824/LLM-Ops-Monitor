import { describe, expect, it } from 'vitest';

import { minutesFromWindow } from './utils';

describe('minutesFromWindow', () => {
  it('returns 60 for 1h', () => {
    expect(minutesFromWindow('1h')).toBe(60);
  });
});

