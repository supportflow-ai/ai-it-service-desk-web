import { useEffect, useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';
import type { AiClassifierProfile } from '../model/ai.types';

interface UseRequesterDraftTriageOptions {
  title?: string;
  description?: string;
  enabled?: boolean;
  sessionVersion?: number;
  debounceMs?: number;
  classifierProfile?: AiClassifierProfile;
}

export function useRequesterDraftTriage({
  title = '',
  description = '',
  enabled = true,
  sessionVersion = 0,
  debounceMs = 400,
  classifierProfile = 'rule',
}: UseRequesterDraftTriageOptions) {
  const form = useId();
  const [debounced, setDebounced] = useState({ title, description, version: 0 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(previous => previous.title === title && previous.description === description
        ? previous : { title, description, version: previous.version + 1 });
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [title, description, debounceMs]);

  const draft = { title: debounced.title.trim(), description: debounced.description.trim() };
  const titleLength = draft.title.length;
  const descriptionLength = draft.description.length;
  const matchesContract = titleLength > 0 && titleLength <= 200 && descriptionLength > 0 && descriptionLength <= 10_000;
  const hasMeaningfulText = titleLength >= 3 || descriptionLength >= 5;

  return useQuery({
    queryKey: aiQueryKeys.classifyDraft(sessionVersion, form, debounced.version, classifierProfile),
    queryFn: ({ signal }) => aiApi.classifyDraft(draft, signal, classifierProfile),
    enabled: enabled && matchesContract && hasMeaningfulText,
    retry: false,
    staleTime: 10_000,
    gcTime: 0,
  });
}
