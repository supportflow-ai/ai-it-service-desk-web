import { Typography } from 'antd';
import type { TicketDto } from '../../model/ticket.types';
import { ticketCategoryLabels } from '../../model/ticketCategories';

export function TicketMetadata({ ticket }: { ticket: TicketDto }) {
  return (
    <div className="tk-detail-meta">
      <dl className="tk-detail-meta-grid">
        <div className="tk-detail-meta-item">
          <dt className="tk-detail-meta-label">Danh mục</dt>
          <dd className="tk-detail-meta-value">{ticketCategoryLabels[ticket.categoryId]}</dd>
        </div>
        <div className="tk-detail-meta-item">
          <dt className="tk-detail-meta-label">Ngày tạo</dt>
          <dd className="tk-detail-meta-value tk-tabular">
            {new Date(ticket.createdAt).toLocaleString('vi-VN')}
          </dd>
        </div>
      </dl>
      <div className="tk-detail-desc-wrap">
        <div className="tk-detail-desc-label">Mô tả chi tiết</div>
        <Typography.Paragraph className="tk-detail-desc-body">
          {ticket.description}
        </Typography.Paragraph>
      </div>
    </div>
  );
}
