import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Alert, Button, Card, Empty, Popconfirm, Progress, Skeleton, Space, Typography } from 'antd';
import { DeleteOutlined, DownloadOutlined, PaperClipOutlined, UploadOutlined } from '@ant-design/icons';
import { ErrorState } from '@/shared/ui/ErrorState';
import { formatFileSize } from '../../lib/formatFileSize';
import { ATTACHMENT_ACCEPT } from '../../validation/attachmentRules';
import type { TicketAttachmentDto } from '../../model/ticket.types';

interface AttachmentProps {
  items: readonly TicketAttachmentDto[];
  allowUpload: boolean;
  canDelete: (attachment: TicketAttachmentDto) => boolean;
  loading: boolean;
  loadError: Error | null;
  uploadFailure: string | null;
  downloadFailure: string | null;
  deleteFailure: string | null;
  onRetry: () => void;
  onUpload: (file: File) => void;
  upload: {
    isUploading: boolean;
    isConfirming: boolean;
    uploadingFileName: string | null;
    progress: number;
    unconfirmed: { fileName: string } | null;
    retryConfirm: () => void;
    discardUnconfirmed: () => void;
    clearError: () => void;
  };
  download: {
    downloadingKey: string | null;
    downloadingKeys?: ReadonlySet<string>;
    download: (file: { storageKey: string; fileName: string }) => void;
    clearError: () => void;
  };
  remove: {
    deletingId: string | null;
    remove: (attachmentId: string) => void;
    clearError: () => void;
  };
}

export function TicketAttachmentView({
  items, allowUpload, canDelete, loading, loadError, uploadFailure, downloadFailure, deleteFailure, onRetry, onUpload, upload, download, remove,
}: AttachmentProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    onUpload(file);
  };

  return (
    <Card
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <PaperClipOutlined style={{ color: 'var(--action-primary)' }} />
          <span>Tệp đính kèm ({items.length})</span>
        </div>
      }
      extra={allowUpload ? (
        <>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: 'none' }}
            accept={ATTACHMENT_ACCEPT}
            aria-label="Chọn tệp đính kèm"
            data-testid="attachment-input"
          />
          <Button
            size="small"
            icon={<UploadOutlined />}
            loading={upload.isUploading}
            disabled={upload.isConfirming}
            onClick={() => fileInputRef.current?.click()}
          >
            Đính kèm tệp
          </Button>
        </>
      ) : (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>Ticket đã kết thúc: không đính kèm thêm được</Typography.Text>
      )}
      variant="outlined"
      style={{
        borderRadius: 'var(--radius-lg)',
        borderColor: 'var(--border-default)',
        background: 'var(--surface-raised)',
        boxShadow: 'var(--shadow-raised)',
      }}
    >
      {loadError && (
        <div style={{ marginBottom: 12 }}>
          <ErrorState error={loadError} onRetry={onRetry} />
        </div>
      )}

      {uploadFailure && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={upload.clearError}
          message={uploadFailure}
          style={{ marginBottom: 12 }}
        />
      )}

      {upload.unconfirmed && (
        <Alert
          type="warning"
          showIcon
          message={`Tệp ${upload.unconfirmed.fileName} đã tải lên nhưng chưa được xác nhận`}
          description="Tệp chỉ thuộc ticket sau khi được xác nhận. Bạn có thể xác nhận lại mà không phải tải tệp lên lần nữa."
          action={(
            <Space>
              <Button size="small" type="primary" loading={upload.isConfirming} onClick={upload.retryConfirm}>Xác nhận lại</Button>
              <Button size="small" disabled={upload.isConfirming} onClick={upload.discardUnconfirmed}>Bỏ qua</Button>
            </Space>
          )}
          style={{ marginBottom: 12 }}
        />
      )}

      {downloadFailure && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={download.clearError}
          message={`Không tải xuống được tệp. ${downloadFailure}`}
          style={{ marginBottom: 12 }}
        />
      )}

      {deleteFailure && (
        <Alert
          type="error"
          showIcon
          closable
          onClose={remove.clearError}
          message={`Không xóa được tệp. ${deleteFailure}`}
          style={{ marginBottom: 12 }}
        />
      )}

      {upload.isUploading && (
        <div style={{ marginBottom: 12 }}>
          <Typography.Text style={{ fontSize: 13 }}>Đang tải lên {upload.uploadingFileName}</Typography.Text>
          <Progress percent={upload.progress} size="small" status="active" />
        </div>
      )}

      {loading && <Skeleton active paragraph={{ rows: 1 }} />}

      {!loading && !loadError && items.length === 0 && (
        <Empty
          description={allowUpload ? 'Chưa có tệp đính kèm nào (Tối đa 10 MB mỗi tệp, 10 tệp và 50 MB mỗi phiếu: PDF, PNG, JPG, DOCX, TXT, ZIP).' : 'Chưa có tệp đính kèm nào.'}
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      )}

      {items.length > 0 && (
        <Space direction="vertical" style={{ width: '100%' }} size={8}>
          {items.map((att) => (
            <div
              key={att.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                padding: '8px 12px',
                background: 'var(--surface-subtle)',
                borderRadius: 'var(--radius-base)',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 180px' }}>
                <PaperClipOutlined style={{ color: 'var(--action-primary)', flexShrink: 0 }} />
                <span style={{ fontWeight: 500, color: 'var(--text-primary)', overflowWrap: 'anywhere', minWidth: 0 }}>{att.fileName}</span>
                <span style={{ color: 'var(--text-subtle)', fontSize: 12, whiteSpace: 'nowrap' }}>
                  ({formatFileSize(att.fileSizeBytes)})
                </span>
              </div>

              <Space size={4}>
                <Button
                  size="small"
                  type="link"
                  icon={<DownloadOutlined />}
                  loading={download.downloadingKeys ? download.downloadingKeys.has(att.storageKey) : download.downloadingKey === att.storageKey}
                  onClick={() => download.download({ storageKey: att.storageKey, fileName: att.fileName })}
                >
                  Tải xuống
                </Button>
                {canDelete(att) && (
                  <Popconfirm
                    title="Xóa tệp đính kèm?"
                    description={`Tệp "${att.fileName}" sẽ bị xóa khỏi ticket.`}
                    okText="Xóa"
                    okButtonProps={{ danger: true }}
                    cancelText="Không"
                    onConfirm={() => remove.remove(att.id)}
                  >
                    <Button
                      size="small"
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`Xóa ${att.fileName}`}
                      loading={remove.deletingId === att.id}
                    />
                  </Popconfirm>
                )}
              </Space>
            </div>
          ))}
        </Space>
      )}
    </Card>
  );
}
