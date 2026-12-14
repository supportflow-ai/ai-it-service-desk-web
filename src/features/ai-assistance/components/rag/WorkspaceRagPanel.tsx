import type { RagSourceAdapter } from '../../model/rag.types';
import { RagEvidencePanel } from './RagEvidencePanel';

interface WorkspaceRagPanelProps {
  ticketId: string;
  sources?: RagSourceAdapter;
  knowledgeSearchPath?: string;
}

/**
 * Vị trí hiển thị RAG trong workspace. Backend đã công bố kết quả NoEvidence.
 * Panel hiển thị trạng thái chưa bật trong lúc luồng truy xuất chờ nghiệm thu và tích hợp.
 */
export function WorkspaceRagPanel({ ticketId, sources, knowledgeSearchPath }: WorkspaceRagPanelProps) {
  return <RagEvidencePanel key={ticketId} result={null} sources={sources} knowledgeSearchPath={knowledgeSearchPath} />;
}
