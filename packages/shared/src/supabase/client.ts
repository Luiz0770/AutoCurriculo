import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/resume.types';

/**
 * Cria uma instância tipada do cliente Supabase.
 *
 * As variáveis de ambiente seguem a convenção VITE_ para compatibilidade
 * com o Web App (Vite) e são passadas como parâmetro para permitir
 * diferentes fontes (import.meta.env no Vite, process.env no Node,
 * chrome.storage na extensão).
 */
export function createSupabaseClient(supabaseUrl: string, supabaseAnonKey: string) {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });
}

export type SupabaseClient = ReturnType<typeof createSupabaseClient>;
