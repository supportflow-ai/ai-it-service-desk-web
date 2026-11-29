import type { TriageDecisionRequest } from '../../src/features/ai-assistance/model/ai.types';
import { triageDecisionWire } from '../../src/features/ai-assistance/api/triageContract';
import type * as Backend from './backend.generated';

export const decisionWire = (value: TriageDecisionRequest): Backend.TriageDecisionRequest => triageDecisionWire(value);
