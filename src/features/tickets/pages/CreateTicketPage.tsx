import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Card, Col, Form, Progress, Row, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '@/shared/ui/ErrorState';
import { useCreateTicket } from '../hooks/useCreateTicket';
import { useUploadNewTicketFiles } from '../hooks/useTicketAttachments';
import { CreateTicketForm } from '../components/forms/CreateTicketForm';
import type { CreatedTicketState } from '../lib/createdTicketState';
import type { CreateTicketPayload, TicketCategory } from '../model/ticket.types';

const { Title } = Typography;

export interface CreateTicketAiContext {
  title?: string;
  description?: string;
  selectedCategory?: string;
  onApplyCategory: (category: TicketCategory) => void;
}

export type CreateTicketAiPanelProp = ReactNode | ((context: CreateTicketAiContext) => ReactNode);

interface CreateTicketPageProps {
  /** Composed by the App: tickets must not depend on ai-assistance, so the AI side panel is injected. */
  aiPanel?: CreateTicketAiPanelProp;
}

export function CreateTicketPage({ aiPanel }: CreateTicketPageProps = {}) {
  const [form] = Form.useForm<CreateTicketPayload>();
  const title = Form.useWatch('title', form);
  const description = Form.useWatch('description', form);
  const selectedCategory = Form.useWatch('categoryId', form);
  const create = useCreateTicket();
  const uploads = useUploadNewTicketFiles();
  const [files, setFiles] = useState<File[]>([]);
  const navigate = useNavigate();
  // A submit still running after the person has left this screen must not pull them back to it.
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => { left.current = true; };
  }, []);

  // The ticket comes first: a file can only be attached to a ticket that exists. A file that
  // fails does not undo the ticket; its page says which ones to attach again.
  const submit = async (payload: CreateTicketPayload) => {
    let ticketId: string;
    try {
      ticketId = (await create.mutateAsync(payload)).id;
    } catch {
      return; // The mutation error is rendered above; the chosen files are kept for a retry.
    }
    let failedUploads: string[];
    try {
      failedUploads = await uploads.uploadAll(ticketId, files);
    } catch {
      return; // The session changed: this screen belongs to the previous account.
    }
    if (left.current) return; // The files were still attached; the person is elsewhere now.
    const state: CreatedTicketState | undefined = failedUploads.length > 0 ? { failedUploads } : undefined;
    navigate(`/requester-dashboard/tickets/${ticketId}`, { state });
  };

  const renderedAiPanel = typeof aiPanel === 'function'
    ? aiPanel({
        title,
        description,
        selectedCategory,
        onApplyCategory: (category: TicketCategory) => form.setFieldValue('categoryId', category),
      })
    : aiPanel;

  return (
    <div className="tk-page tk-create-page">
      <div className="tk-page-header">
        <div className="tk-page-header-copy">
          <span className="tk-page-kicker" aria-hidden="true" />
          <Title level={2} className="tk-page-title">
            Tạo yêu cầu
          </Title>
        </div>
      </div>

      {create.error && (
        <div className="tk-section-gap">
          <ErrorState error={create.error} />
        </div>
      )}

      <Row gutter={[24, 24]} align="top">
        <Col xs={24} lg={renderedAiPanel ? 15 : 24}>
          <Card variant="outlined" className="tk-sheet-card tk-form-card">
            <CreateTicketForm
              form={form}
              pending={create.isPending || uploads.progress !== null}
              files={files}
              onFilesChange={setFiles}
              onCancel={() => navigate('/requester-dashboard/tickets')}
              onSubmit={submit}
            />
            {uploads.progress && (
              <div className="tk-upload-progress" role="status">
                <Typography.Text style={{ fontSize: 13 }}>
                  Đã tạo yêu cầu. Đang tải tệp {uploads.progress.current}/{uploads.progress.total}: {uploads.progress.fileName}
                </Typography.Text>
                <Progress percent={uploads.progress.percent} size="small" status="active" />
              </div>
            )}
          </Card>
        </Col>

        {/* AI is side assistance (PRD UX-02): submitting never depends on it. */}
        {renderedAiPanel && <Col xs={24} lg={9}>{renderedAiPanel}</Col>}
      </Row>
    </div>
  );
}
