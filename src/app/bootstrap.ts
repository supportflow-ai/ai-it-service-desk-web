import config from './config';
import { sessionStore } from '@/features/auth';
import { configureSessionClient } from './configureSessionClient';

export function bootstrap() {
  const ready = sessionStore.restore();
  configureSessionClient(config.apiBaseUrl);
  return ready;
}
