import { Link } from 'react-router-dom';
import { SupportFlowBrand } from '@/shared/brand';

export function NotFoundPage() {
  return (
    <main className="app-status-shell">
      <section className="app-status-card" aria-labelledby="status-404-title">
        <Link to="/" className="app-status-brand" aria-label="SupportFlow – Trang chủ">
          <SupportFlowBrand />
        </Link>
        <div className="app-status-eyebrow">
          <span className="app-status-code app-status-code--info">404</span>
        </div>
        <h1 id="status-404-title" className="app-status-title">
          Không tìm thấy trang
        </h1>
        <p className="app-status-desc">Không tìm thấy trang.</p>
        <Link to="/" className="app-status-cta">
          Về trang chủ
        </Link>
      </section>
    </main>
  );
}
