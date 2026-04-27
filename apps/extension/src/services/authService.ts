import { createSupabaseClient } from '@autocurriculo/shared';

/**
 * Serviço de autenticação da extensão Chrome.
 *
 * Armazena credenciais Supabase em chrome.storage.session
 * (disponível apenas enquanto o navegador está aberto, mais seguro que localStorage).
 */

const SUPABASE_URL = 'https://mhetfkxjjajszqyodbxl.supabase.co'; // TODO: configurar via build
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1oZXRma3hqamFqc3pxeW9kYnhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMjE4MTcsImV4cCI6MjA5Mjc5NzgxN30.xuaMd4USOHGc56FSH5B32Am21R6qlrvXG3yW0DZsyDU'; // TODO: configurar via build

const supabase = createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  // Salvar sessão no chrome.storage.session
  if (data.session) {
    await chrome.storage.session.set({
      supabase_session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      },
    });
  }

  return data.session;
}

export async function signOut() {
  await supabase.auth.signOut();
  await chrome.storage.session.remove('supabase_session');
}

export async function getSession() {
  const result = await chrome.storage.session.get('supabase_session');
  const stored = result.supabase_session;

  if (!stored) return null;

  // Restaurar sessão no Supabase client
  const { data, error } = await supabase.auth.setSession({
    access_token: stored.access_token,
    refresh_token: stored.refresh_token,
  });

  if (error) {
    await chrome.storage.session.remove('supabase_session');
    return null;
  }

  return data.session;
}

export { supabase };
