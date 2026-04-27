/**
 * Adapter Gupy — Portal de vagas Gupy (gupy.io)
 *
 * A Gupy usa formulários com componentes React.
 * Este adapter utiliza seletores mais específicos quando
 * o mapeamento genérico não é suficiente.
 */

import { fillField, normalizeText, getValueFromResume } from '@autocurriculo/shared';
import type { FullResume } from '@autocurriculo/shared';

/**
 * Mapeamento de seletores específicos do Gupy.
 * Chave: fieldKey do resume, Valor: seletor CSS ou estratégia de detecção.
 */
const gupySelectorMap: Record<string, string[]> = {
  full_name: [
    'input[name="name"]',
    'input[data-testid="name"]',
    'input[placeholder*="nome"]',
  ],
  email: [
    'input[name="email"]',
    'input[type="email"]',
    'input[data-testid="email"]',
  ],
  phone: [
    'input[name="mobile"]',
    'input[name="phone"]',
    'input[data-testid="mobile"]',
    'input[placeholder*="telefone"]',
    'input[placeholder*="celular"]',
  ],
  linkedin_url: [
    'input[name="linkedin"]',
    'input[placeholder*="linkedin"]',
  ],
};

export function gupyAdapter(resume: FullResume): number {
  let filledCount = 0;

  for (const [fieldKey, selectors] of Object.entries(gupySelectorMap)) {
    const value = getValueFromResume(resume, fieldKey);
    if (!value) continue;

    for (const selector of selectors) {
      const element = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
      if (element) {
        fillField(element, value);
        filledCount++;
        break; // Um match por campo é suficiente
      }
    }
  }

  // Fallback: procurar campos restantes por label/placeholder
  const allInputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input:not([type="hidden"]):not([type="submit"]), textarea'
  );

  allInputs.forEach((input) => {
    // Pular campos já preenchidos
    if (input.value) return;

    // Encontrar label
    const label = input.id
      ? document.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`)
      : null;

    const hints = [
      input.name,
      input.placeholder,
      label?.textContent,
      input.getAttribute('aria-label'),
    ]
      .filter(Boolean)
      .map((h) => normalizeText(h!));

    // Verificar cada hint contra o resumo
    const fieldKeys = ['full_name', 'email', 'phone', 'summary', 'linkedin_url'];
    for (const key of fieldKeys) {
      const val = getValueFromResume(resume, key);
      if (!val) continue;

      const aliases: Record<string, string[]> = {
        full_name: ['nome', 'name'],
        email: ['email'],
        phone: ['telefone', 'celular', 'phone'],
        summary: ['resumo', 'objetivo', 'about'],
        linkedin_url: ['linkedin'],
      };

      const keyAliases = aliases[key] ?? [];
      for (const alias of keyAliases) {
        if (hints.some((h) => h.includes(alias))) {
          fillField(input, val);
          filledCount++;
          return;
        }
      }
    }
  });

  return filledCount;
}
