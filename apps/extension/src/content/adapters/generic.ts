/**
 * Adapter Genérico — Formulários HTML padrão
 *
 * Usa o motor de autofill do pacote shared (fieldMapper)
 * como fallback para qualquer site.
 */

import { autofillForm } from '@autocurriculo/shared';
import type { FullResume } from '@autocurriculo/shared';

export function genericAdapter(resume: FullResume): number {
  return autofillForm(resume, document);
}
