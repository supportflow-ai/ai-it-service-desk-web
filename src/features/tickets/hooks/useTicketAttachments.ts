import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth, sessionStore } from '@/features/auth';
import { ticketAttachmentApi } from '../api/ticketAttachmentApi';
import { ticketKeys } from '../api/ticketQueries';
import { isTicketId } from '../validation/ticketId';
import { AppError, normalizeError } from '@/shared/api/httpError';
import { openDownloadUrl } from '../lib/openDownloadUrl';
import { useRef, useState } from 'react';
import { confirmUploadedAttachment, isRetryableConfirmError, uploadAttachment } from '../lib/uploadAttachment';
import type { UnconfirmedUpload } from '../lib/uploadAttachment';
import { validateAttachmentFile, validateTicketCapacity } from '../validation/attachmentRules';
import { useTicketWrite } from './useTicketWrite';

export function useTicketAttachments(ticketId: string) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: ticketKeys.attachments(sessionVersion, ticketId),
    queryFn: ({ signal }) => ticketAttachmentApi.getTicketAttachments(ticketId, signal),
    enabled: status === 'authenticated' && isTicketId(ticketId),
  });
}

interface DownloadRequest {
  storageKey: string;
  fileName: string;
}

export function useAttachmentDownload(ticketId: string) {
  const { sessionVersion } = useAuth();
  const inFlightRef = useRef<Set<string>>(new Set());
  const [downloadingKeys, setDownloadingKeys] = useState<ReadonlySet<string>>(() => new Set());
  const mutation = useMutation({
    mutationKey: ['tickets', sessionVersion, 'download-attachment', ticketId],
    mutationFn: async ({ storageKey }: DownloadRequest) => {
      inFlightRef.current.add(storageKey);
      setDownloadingKeys((prev) => {
        const next = new Set(prev);
        next.add(storageKey);
        return next;
      });
      try {
        const result = await ticketAttachmentApi.getAttachmentDownloadUrl(ticketId, storageKey);
        if (sessionStore.getSnapshot().version !== sessionVersion) {
          throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
        }
        return result;
      } finally {
        inFlightRef.current.delete(storageKey);
        setDownloadingKeys((prev) => {
          if (!prev.has(storageKey)) return prev;
          const next = new Set(prev);
          next.delete(storageKey);
          return next;
        });
      }
    },
    retry: false,
    onSuccess: (result, { fileName }) => openDownloadUrl(result.downloadUrl, fileName),
  });

  return {
    download: (request: DownloadRequest) => {
      if (inFlightRef.current.has(request.storageKey)) return;
      inFlightRef.current.add(request.storageKey);
      mutation.mutate(request);
    },
    downloadingKey: mutation.isPending ? mutation.variables.storageKey : null,
    downloadingKeys,
    error: mutation.error,
    clearError: mutation.reset,
  };
}

export function useDeleteAttachment(ticketId: string) {
  const inFlightRef = useRef<Set<string>>(new Set());
  const mutation = useTicketWrite({
    ticketId,
    action: 'delete',
    change: 'attachments',
    write: async (attachmentId: string) => {
      inFlightRef.current.add(attachmentId);
      try {
        await ticketAttachmentApi.deleteTicketAttachment(ticketId, attachmentId);
      } finally {
        inFlightRef.current.delete(attachmentId);
      }
    },
  });

  return {
    remove: (attachmentId: string) => {
      if (inFlightRef.current.has(attachmentId)) return;
      inFlightRef.current.add(attachmentId);
      mutation.mutate(attachmentId);
    },
    deletingId: mutation.isPending ? mutation.variables : null,
    error: mutation.error,
    clearError: mutation.reset,
  };
}

/**
 * A file belongs to the ticket only once the backend confirms it, so the upload is not done
 * until step 3 succeeds; the attachment list is then refreshed from the server.
 *
 * When only the confirmation fails for a reason that may pass, the file is already in storage:
 * it is kept as `unconfirmed` so the person can confirm it again without sending it a second time.
 */
export function useUploadAttachment(ticketId: string) {
  const { sessionVersion } = useAuth();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [unconfirmed, setUnconfirmed] = useState<UnconfirmedUpload | null>(null);

  const assertSameSession = () => {
    if (sessionStore.getSnapshot().version !== sessionVersion) {
      throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
    }
  };

  const mutation = useTicketWrite({
    ticketId,
    action: 'upload',
    change: 'attachments',
    write: async (file: File) => {
      let reached: UnconfirmedUpload | null = null;
      try {
        const attachment = await uploadAttachment(ticketId, file, {
          onProgress: setProgress,
          checkpoint: assertSameSession,
          onUploaded: (upload) => { reached = upload; },
        });
        setUnconfirmed(null);
        return attachment;
      } catch (error) {
        setUnconfirmed(reached && isRetryableConfirmError(error) ? reached : null);
        throw error;
      }
    },
  });

  const confirmAgain = useTicketWrite({
    ticketId,
    action: 'confirm',
    change: 'attachments',
    write: async (upload: UnconfirmedUpload) => {
      try {
        const attachment = await confirmUploadedAttachment(ticketId, upload);
        setUnconfirmed(null);
        return attachment;
      } catch (error) {
        if (!isRetryableConfirmError(error)) setUnconfirmed(null);
        throw error;
      }
    },
  });

  /**
   * Validates locally first, so a rejected file never reaches the API. `attached` are the files the
   * ticket already has, for its quota; without them only the backend can refuse a full ticket.
   */
  const upload = (file: File, attached: readonly { fileSizeBytes: number }[] = []) => {
    if (mutation.isPending || confirmAgain.isPending) return;
    mutation.reset();
    confirmAgain.reset();
    setUnconfirmed(null);
    const invalid = validateAttachmentFile(file) ?? validateTicketCapacity(attached.map((item) => item.fileSizeBytes), file);
    setValidationError(invalid);
    if (invalid) return;
    setProgress(0);
    mutation.mutate(file);
  };

  const retryConfirm = () => {
    if (!unconfirmed) return;
    mutation.reset();
    confirmAgain.reset();
    confirmAgain.mutate(unconfirmed);
  };

  const clearError = () => {
    setValidationError(null);
    mutation.reset();
    confirmAgain.reset();
  };

  /** Gives up on confirming: the file stays in storage unattached, and the person may pick it again. */
  const discardUnconfirmed = () => {
    clearError();
    setUnconfirmed(null);
  };

  return {
    upload,
    progress,
    isUploading: mutation.isPending,
    uploadingFileName: mutation.isPending ? mutation.variables.name : null,
    validationError,
    error: confirmAgain.error ?? mutation.error,
    unconfirmed: unconfirmed ? { fileName: unconfirmed.metadata.fileName } : null,
    isConfirming: confirmAgain.isPending,
    retryConfirm,
    discardUnconfirmed,
    clearError,
  };
}

export interface NewTicketUploadProgress {
  current: number;
  total: number;
  fileName: string;
  percent: number;
}

/**
 * Attaches the files chosen on the create screen to the ticket just created, one after another.
 * A failed file does not stop the others; their names are returned. A session change stops all.
 */
export function useUploadNewTicketFiles() {
  const { sessionVersion } = useAuth();
  const [progress, setProgress] = useState<NewTicketUploadProgress | null>(null);

  const checkpoint = () => {
    if (sessionStore.getSnapshot().version !== sessionVersion) {
      throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
    }
  };

  const uploadAll = async (ticketId: string, files: readonly File[]) => {
    const failed: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress({ current: index + 1, total: files.length, fileName: file.name, percent: 0 });
        try {
          await uploadAttachment(ticketId, file, {
            checkpoint,
            onProgress: (percent) => setProgress((value) => value && { ...value, percent }),
          });
        } catch (error) {
          if (normalizeError(error).kind === 'canceled') throw error;
          failed.push(file.name);
        }
      }
    } finally {
      setProgress(null);
    }
    return failed;
  };

  return { uploadAll, progress };
}
