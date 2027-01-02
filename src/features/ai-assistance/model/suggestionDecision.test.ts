import { describe, expect, it } from 'vitest';
import { OVERRIDE_REASON_MAX_LENGTH, acceptBlockReason, decisionStatusMeta, validateOverride } from './suggestionDecision';
import { reviewHint } from './triageDisplay';
import { canReviewSuggestion, reviewBlockReason } from './reviewEligibility';

describe('override rules', () => {
  it('needs at least one replacement value and a non-blank reason within the limit', () => {
    expect(validateOverride('x', false)).toBe('Chọn ít nhất một giá trị thay thế.');
    expect(validateOverride('   ', true)).toBe('Nhập lý do điều chỉnh.');
    expect(validateOverride('x'.repeat(OVERRIDE_REASON_MAX_LENGTH + 1), true)).toMatch(/tối đa/);
    expect(validateOverride('Ảnh hưởng cả phòng', true)).toBeNull();
  });
});

describe('review eligibility', () => {
  it('allows a decision only with a handler, a valid revision and a fresh, non-manual result', () => {
    expect(canReviewSuggestion(0, false, false, true)).toBe(true);
    expect(reviewBlockReason(3, false, false, false)).toMatch(/chưa có API/);
    expect(reviewBlockReason(-1, false, false, true)).toMatch(/revision/);
    expect(reviewBlockReason(1.5, false, false, true)).toMatch(/revision/);
    expect(reviewBlockReason(3, true, false, true)).toMatch(/cũ/);
    expect(reviewBlockReason(3, false, true, true)).toMatch(/thủ công/);
  });
});

describe('confidence and decision wording (TC-367)', () => {
  it('asks for review by band as the backend defines it', () => {
    expect(reviewHint('High')).toBeNull();
    expect(reviewHint('Medium')?.label).toBe('Nên rà soát');
    expect(reviewHint('Low')?.label).toBe('Cần xem xét kỹ');
    expect(reviewHint(null)).toMatchObject({ label: 'Cần xem xét kỹ', detail: 'AI không có điểm tin cậy cho gợi ý này.' });
  });

  it('names the decision status of an analysis', () => {
    expect(decisionStatusMeta(null).label).toBe('Chờ quyết định');
    expect(decisionStatusMeta('Pending').label).toBe('Chờ quyết định');
    expect(decisionStatusMeta('Accepted').label).toBe('Đã chấp nhận');
    expect(decisionStatusMeta('Overridden').label).toBe('Đã điều chỉnh');
    expect(decisionStatusMeta('Rejected').label).toBe('Đã từ chối');
    expect(decisionStatusMeta('Other')).toEqual({ label: 'Other', color: 'default' });
  });
});

describe('accept guard', () => {
  it('blocks Accept when Impact or Urgency is missing and allows it when both are present', () => {
    expect(acceptBlockReason('Low', 'High')).toBeNull();
    expect(acceptBlockReason(null, 'High')).toMatch(/Mức ảnh hưởng/);
    expect(acceptBlockReason(null, 'High')).not.toMatch(/Mức khẩn cấp/);
    expect(acceptBlockReason('Medium', null)).toMatch(/Mức khẩn cấp/);
    expect(acceptBlockReason('Medium', null)).not.toMatch(/Mức ảnh hưởng/);
    expect(acceptBlockReason(null, null)).toMatch(/Mức ảnh hưởng và Mức khẩn cấp/);
  });
});
