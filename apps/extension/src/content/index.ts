/**
 * Content Script Principal
 *
 * Injetado nas páginas dos portais de vagas.
 * Recebe mensagens do popup/background e executa o autofill.
 */

import { autofillForm } from '@autocurriculo/shared';
import type { FullResume } from '@autocurriculo/shared';
import { gupyAdapter } from './adapters/gupy';
import { genericAdapter } from './adapters/generic';

// Detectar plataforma atual
function detectPlatform(): string {
  const hostname = window.location.hostname;
  if (hostname.includes('gupy.io')) return 'gupy';
  if (hostname.includes('linkedin.com')) return 'linkedin';
  if (hostname.includes('catho.com.br')) return 'catho';
  if (hostname.includes('infojobs.com.br')) return 'infojobs';
  return 'generic';
}

// Escolher adapter baseado na plataforma
function getAdapter(platform: string) {
  switch (platform) {
    case 'gupy':
      return gupyAdapter;
    default:
      return genericAdapter;
  }
}

// Listener de mensagens do popup/background
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'AUTOFILL') {
    handleAutofill()
      .then(sendResponse)
      .catch((err) => {
        sendResponse({ success: false, error: err.message });
      });
    return true; // Canal assíncrono
  }
});

async function handleAutofill(): Promise<{ success: boolean; filledCount?: number; error?: string }> {
  try {
    // Solicitar dados do currículo ao background
    const response = await chrome.runtime.sendMessage({ action: 'GET_RESUME_DATA' });

    if (!response?.success || !response.data) {
      return { success: false, error: response?.error || 'Não foi possível obter dados do currículo' };
    }

    const resume: FullResume = response.data;
    const platform = detectPlatform();
    const adapter = getAdapter(platform);

    // Tentar adapter específico primeiro, fallback para genérico
    let filledCount = await adapter(resume);

    // Se o adapter específico preencheu pouco, tentar o genérico também
    if (filledCount === 0 && platform !== 'generic') {
      filledCount = autofillForm(resume);
    }

    return { success: true, filledCount };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro no autofill' };
  }
}
