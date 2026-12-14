import { isRecord } from '@/shared/lib/guards';

export function readMessageResult(value: unknown): { message: string } {
  if (!isRecord(value) || typeof value.message !== 'string') {
    return { message: 'Thao tác thành công.' };
  }
  return { message: value.message };
}
