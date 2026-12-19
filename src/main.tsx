import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { bootstrap } from './app/bootstrap';

const ready = bootstrap();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    {ready ? <App /> : (
      <main role="alert">
        <h1>Không thể truy cập bộ nhớ trình duyệt</h1>
        <p>Hãy cho phép lưu dữ liệu trang hoặc giải phóng dung lượng, rồi thử lại.</p>
        <button onClick={() => window.location.reload()}>Thử lại</button>
      </main>
    )}
  </StrictMode>,
);
