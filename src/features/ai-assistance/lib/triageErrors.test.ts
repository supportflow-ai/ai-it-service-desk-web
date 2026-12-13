import { describe, expect, it } from 'vitest';
import { AppError } from '@/shared/api/httpError';
import { triageErrorMessage } from './triageErrors';

const http = (status: number) => new AppError('x', 'http', status);

describe('triageErrorMessage', () => {
  it('explains a 409 on a decision as a ticket that changed and was reloaded', () => {
    expect(triageErrorMessage(http(409), 'decision')).toContain('đã được tải lại');
  });

  it('explains a 503 for both a decision and a new analysis', () => {
    expect(triageErrorMessage(http(503), 'decision')).toContain('tạm thời không khả dụng');
    expect(triageErrorMessage(http(503), 'reanalyze')).toContain('tạm thời không khả dụng');
  });

  it('leaves every other failure to the generic error state', () => {
    expect(triageErrorMessage(http(409), 'reanalyze')).toBeNull();
    expect(triageErrorMessage(http(500), 'decision')).toBeNull();
    expect(triageErrorMessage(new Error('boom'), 'decision')).toBeNull();
  });
});
