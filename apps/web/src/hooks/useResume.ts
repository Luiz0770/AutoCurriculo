import { useState, useEffect, useCallback } from 'react';
import type { FullResume } from '@autocurriculo/shared';
import { getFullResume } from '../services/resumeService';

interface UseResumeReturn {
  resume: FullResume | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook para carregar e gerenciar o currículo completo do usuário.
 */
export function useResume(): UseResumeReturn {
  const [resume, setResume] = useState<FullResume | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResume = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getFullResume();
      setResume(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar currículo';
      setError(message);
      console.error('useResume error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResume();
  }, [fetchResume]);

  return { resume, loading, error, refetch: fetchResume };
}
