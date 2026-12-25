import { Button, Form } from 'antd';
import type { FormInstance } from 'antd';
import type { CreateTicketPayload } from '../../model/ticket.types';
import { AttachmentPicker } from '../attachments/AttachmentPicker';
import { TicketFields } from './TicketFields';

interface CreateTicketFormProps {
  form: FormInstance<CreateTicketPayload>;
  pending: boolean;
  files: readonly File[];
  onFilesChange: (files: File[]) => void;
  onSubmit: (payload: CreateTicketPayload) => Promise<void>;
  onCancel: () => void;
}

export function CreateTicketForm({ form, pending, files, onFilesChange, onSubmit, onCancel }: CreateTicketFormProps) {
  return (
    <Form<CreateTicketPayload>
      form={form}
      layout="vertical"
      scrollToFirstError={{ focus: true }}
      onFinish={onSubmit}
      disabled={pending}
    >
      <TicketFields />
      <div className="tk-form-hint">
        Nên nêu thời điểm xảy ra lỗi và nội dung thông báo lỗi.
      </div>

      {/* PRD US-062: files can be chosen here; they are attached once the ticket exists. */}
      <AttachmentPicker files={files} onChange={onFilesChange} disabled={pending} />

      <div className="tk-form-actions">
        <Button onClick={onCancel}>
          Hủy
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={pending}
          className="tk-form-submit"
        >
          Gửi yêu cầu
        </Button>
      </div>
    </Form>
  );
}
