import { useAuth } from '@/features/auth';
import { TicketAttachmentView } from './TicketAttachmentView';
import { useAttachmentDownload, useDeleteAttachment, useTicketAttachments, useUploadAttachment } from '../../hooks/useTicketAttachments';
import { describeTicketError, isAccessLostError } from '../../lib/ticketErrorMessage';
import type { TicketStatus } from '../../model/ticket.types';
import { canAttachFiles, canDeleteAttachment } from '../../model/ticketPermissions';

interface TicketAttachmentSectionProps {
  ticketId: string;
  /** An ended ticket keeps its files downloadable but takes no new ones. */
  status: TicketStatus;
}

const attachmentMessages = {
  400: 'Không thể đính kèm tệp: chỉ chấp nhận PDF, PNG, JPG, DOCX, TXT, ZIP tối đa 10 MB, mỗi phiếu tối đa 10 tệp và 50 MB, hoặc yêu cầu tải lên đã hết hạn. Vui lòng chọn lại tệp.',
};

const deleteAttachmentMessages = {
  403: 'Chỉ người tải lên hoặc quản trị viên mới có quyền xóa tệp đính kèm.',
  404: 'Không tìm thấy tệp đính kèm hoặc tệp đã bị xóa.',
};

/** Callers must remount this section (key={ticketId}) when the ticket changes. */
export function TicketAttachmentSection({ ticketId, status }: TicketAttachmentSectionProps) {
  const { user } = useAuth();
  const allowUpload = canAttachFiles({ status });
  const attachments = useTicketAttachments(ticketId);
  const upload = useUploadAttachment(ticketId);
  const download = useAttachmentDownload(ticketId);
  const remove = useDeleteAttachment(ticketId);
  const items = attachments.data && !isAccessLostError(attachments.error) ? attachments.data : [];

  const uploadFailure = upload.validationError
    ?? (upload.error ? describeTicketError(upload.error, attachmentMessages)?.message ?? null : null);
  const downloadFailure = download.error ? describeTicketError(download.error)?.message ?? null : null;
  const deleteFailure = remove.error ? describeTicketError(remove.error, deleteAttachmentMessages)?.message ?? null : null;

  return (
    <TicketAttachmentView
      items={items}
      allowUpload={allowUpload}
      canDelete={(attachment) => canDeleteAttachment(user, attachment)}
      loading={attachments.isPending}
      loadError={attachments.error}
      uploadFailure={uploadFailure}
      downloadFailure={downloadFailure}
      deleteFailure={deleteFailure}
      onRetry={() => { void attachments.refetch(); }}
      onUpload={(file) => upload.upload(file, items)}
      upload={upload}
      download={download}
      remove={remove}
    />
  );
}
