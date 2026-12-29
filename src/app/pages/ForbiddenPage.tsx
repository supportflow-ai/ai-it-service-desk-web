import { Link } from 'react-router-dom';
import { SupportFlowBrand } from '@/shared/brand';

export function ForbiddenPage() {
  return (
    <main className="app-status-shell">
      <section className="app-status-card" aria-labelledby="status-403-title">
        <Link to="/" className="app-status-brand" aria-label="SupportFlow – Trang chủ">
          <SupportFlowBrand />
        </Link>
        <div className="app-status-eyebrow">
          <span className="app-status-code app-status-code--danger">403</span>
        </div>
        <h1 id="status-403-title" className="app-status-title">
          Không có quyền truy cập
        </h1>
        <p className="app-status-desc">Bạn không có quyền truy cập trang này.</p>
        <Link to="/" className="app-status-cta">
          Về trang chủ
        </Link>
      </section>
    </main>
  );
}
