/**
 * Background Service Worker (Manifest v3)
 *
 * Responsável por:
 * - Gerenciar ciclo de vida da extensão
 * - Intermediar mensagens entre popup e content scripts
 * - Buscar dados do Supabase e enviar para content scripts
 */

import { getSession, supabase } from '../services/authService';
import type { FullResume } from '@autocurriculo/shared';

// Listener de mensagens
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'GET_RESUME_DATA') {
    handleGetResumeData().then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true; // Mantém canal aberto para resposta assíncrona
  }

  if (message.action === 'CHECK_AUTH') {
    getSession().then((session) => {
      sendResponse({ authenticated: !!session });
    });
    return true;
  }
});

/**
 * Busca todos os dados do currículo do usuário autenticado.
 */
async function handleGetResumeData(): Promise<{ success: boolean; data?: FullResume; error?: string }> {
  const session = await getSession();
  if (!session) {
    return { success: false, error: 'Usuário não autenticado' };
  }

  const userId = session.user.id;

  try {
    const [profileRes, summaryRes, expRes, eduRes, skillsRes, languagesRes, certificatesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('resume_summaries').select('*').eq('user_id', userId).single(),
      supabase.from('experiences').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      supabase.from('education').select('*').eq('user_id', userId).order('start_date', { ascending: false }),
      supabase.from('skills').select('*').eq('user_id', userId).order('name'),
      supabase.from('languages').select('*').eq('user_id', userId).order('language'),
      supabase.from('certificates').select('*').eq('user_id', userId).order('course_name'),
    ]);

    if (profileRes.error) throw profileRes.error;

    const resume: FullResume = {
      profile: profileRes.data,
      summary: summaryRes.data ?? null,
      experiences: expRes.data ?? [],
      education: eduRes.data ?? [],
      skills: skillsRes.data ?? [],
      languages: languagesRes.data ?? [],
      certificates: certificatesRes.data ?? [],
    };

    return { success: true, data: resume };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro desconhecido' };
  }
}

// Log de instalação
chrome.runtime.onInstalled.addListener(() => {
  console.log('AutoCurriculo extension installed.');
});
