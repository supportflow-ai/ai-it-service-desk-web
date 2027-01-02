import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Alert, Button, Space, Typography } from 'antd';
import { DeleteOutlined, PaperClipOutlined } from '@ant-design/icons';
import { formatFileSize } from '../../lib/formatFileSize';
import { ATTACHMENT_ACCEPT, validateAttachmentFile, validateTicketCapacity } from '../../validation/attachmentRules';

interface AttachmentPickerProps {
  files: readonly File[];
  onChange: (files: File[]) => void;
  disabled?: boolean;
}

const sameFile = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

/** Files are checked against the backend limits as they are chosen; only valid ones are kept. */
export function AttachmentPicker({ files, onChange, disabled }: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rejected, setRejected] = useState<string[]>([]);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    const kept = [...files];
    const problems: string[] = [];
    for (const file of picked) {
      const invalid = validateAttachmentFile(file);
      if (invalid) problems.push(`${file.name}: ${invalid}`);
      else if (!kept.some((existing) => sameFile(existing, file))) {
        const full = validateTicketCapacity(kept.map((existing) => existing.size), file);
        if (full) problems.push(`${file.name}: ${full}`);
        else kept.push(file);
      }
    }
    setRejected(problems);
    onChange(kept);
  };

  return (
    <div className="tk-picker">
      <input
        type="file"
        multiple
        ref={inputRef}
        onChange={pick}
        style={{ display: 'none' }}
        accept={ATTACHMENT_ACCEPT}
        aria-label="Chọn tệp đính kèm"
        data-testid="create-attachment-input"
      />
      <Button className="tk-picker-btn" icon={<PaperClipOutlined />} disabled={disabled} onClick={() => inputRef.current?.click()}>
        Đính kèm tệp
      </Button>
      <Typography.Text type="secondary" className="tk-picker-help">
        PDF, PNG, JPG, DOCX, TXT, ZIP, tối đa 10 MB mỗi tệp, 10 tệp và 50 MB mỗi yêu cầu. Tệp được tải lên ngay sau khi yêu cầu được tạo.
      </Typography.Text>

      {rejected.length > 0 && (
        <Alert
          type="error"
          showIcon
          className="tk-alert tk-picker-alert"
          closable={{ closeIcon: true, 'aria-label': 'Đóng thông báo' }}
          onClose={() => setRejected([])}
          message="Không thêm được tệp"
          description={rejected.map((problem) => <div key={problem}>{problem}</div>)}
        />
      )}

      {files.length > 0 && (
        <Space direction="vertical" className="tk-picker-list" size={8}>
          {files.map((file) => (
            <div
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="tk-picker-row"
            >
              <span className="tk-picker-file">
                <PaperClipOutlined className="tk-picker-file-icon" />
                <span className="tk-picker-file-name">{file.name}</span>
                <span className="tk-picker-file-size"> ({formatFileSize(file.size)})</span>
              </span>
              <Button
                type="text"
                size="small"
                icon={<DeleteOutlined />}
                disabled={disabled}
                aria-label={`Bỏ tệp ${file.name}`}
                onClick={() => onChange(files.filter((existing) => !sameFile(existing, file)))}
              />
            </div>
          ))}
        </Space>
      )}
    </div>
  );
}
