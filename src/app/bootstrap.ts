import config from './config';
import { sessionStore } from '@/features/auth';
import { configureSessionClient } from './configureSessionClient';

export function bootstrap() {
  sessionStore.restore();
  configureSessionClient(config.apiBaseUrl);
}
