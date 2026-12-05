import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { aiApi } from '../api/aiApi';
import { aiQueryKeys } from '../api/aiQueries';

interface UseRequesterDraftTriageOptions {
  title?: string;
  description?: string;
  enabled?: boolean;
  debounceMs?: number;
}

export function useRequesterDraftTriage({
  title = '',
  description = '',
  enabled = true,
  debounceMs = 400,
}: UseRequesterDraftTriageOptions) {
  const [debounced, setDebounced] = useState({ title, description });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced({ title, description });
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [title, description, debounceMs]);

  const draft = { title: debounced.title.trim(), description: debounced.description.trim() };
  const titleLength = draft.title.length;
  const descriptionLength = draft.description.length;
  const matchesContract = titleLength > 0 && titleLength <= 200 && descriptionLength > 0 && descriptionLength <= 10_000;
  const hasMeaningfulText = titleLength >= 3 || descriptionLength >= 5;

  return useQuery({
    queryKey: aiQueryKeys.classifyDraft(draft.title, draft.description),
    queryFn: ({ signal }) => aiApi.classifyDraft(draft, signal),
    enabled: enabled && matchesContract && hasMeaningfulText,
    retry: false,
    staleTime: 60_000,
  });
}
