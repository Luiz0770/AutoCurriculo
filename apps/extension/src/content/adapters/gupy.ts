/**
 * Adapter Gupy — Portal de vagas Gupy (gupy.io)
 *
 * Os formulários da Gupy são React. Preferimos casar campos pelo `id`
 * (mais estável que name/placeholder), e quando isso não é possível
 * caímos para um fallback baseado em label/placeholder.
 */

import { fillField, normalizeText, getValueFromResume } from '@autocurriculo/shared';
import type { FullResume, Gender, LanguageLevel, AchievementType } from '@autocurriculo/shared';
import { fillGupyCombobox, waitForElement } from './gupy-combobox';

/** Mapeia o nível em pt-BR (enum do banco) para o `data-key` da Gupy. */
const GUPY_LEVEL_KEY: Record<LanguageLevel, string> = {
  basico: 'basic',
  intermediario: 'intermediate',
  avancado: 'advanced',
  fluente: 'fluent',
};

/** Mapeia o tipo de conquista (enum do banco) para o `data-key` da Gupy. */
const GUPY_ACHIEVEMENT_KEY: Record<AchievementType, string> = {
  certificates:     'certificates',
  courses:          'courses',
  acknowledgements: 'acknowledgements',
  volunteer_work:   'volunteer_work',
};

// ============================================================
// Mapeamentos específicos da Gupy
// ============================================================

/** Sexo — cada valor mapeia para o id da label clicável correspondente no formulário Gupy. */
const genderIdMap: Record<Gender, string> = {
  feminino: 'gender-female',
  masculino: 'gender-male',
  nao_binario: 'gender-non-binary',
  outro: 'gender-others',
  prefiro_nao_informar: 'gender-no-answer',
};

// ============================================================
// Helpers
// ============================================================

type FillableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isFillable(el: Element | null): el is FillableElement {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  );
}

/** Preenche um campo localizado por id. Retorna true se preencheu. */
function fillById(id: string, value: string | null | undefined): boolean {
  if (!value) return false;
  const el = document.getElementById(id);
  if (!isFillable(el)) return false;
  fillField(el, value);
  return true;
}

/** Clica em uma label localizada por id. Retorna true se encontrou e clicou. */
function selectLabelById(id: string): boolean {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLLabelElement)) return false;
  el.click();
  return true;
}

// ============================================================
// Adapter principal
// ============================================================

export async function gupyAdapter(resume: FullResume): Promise<number> {
  let filledCount = 0;
  const { profile, experiences, education, languages, certificates } = resume;

  // ---------- Dados pessoais ----------
  if (fillById('addressZipCode', profile.cep)) filledCount++;
  if (fillById('addressStreet', profile.street)) filledCount++;
  if (fillById('linkedinProfileUrl', profile.linkedin_url)) filledCount++;

  // Sexo (clica na label pelo id)
  if (profile.gender && genderIdMap[profile.gender]) {
    if (selectLabelById(genderIdMap[profile.gender])) filledCount++;
  }

  // ---------- Experiências (índice começa em 0) ----------
  experiences.forEach((exp, idx) => {
    if (fillById(`companyName-${idx}`, exp.company)) filledCount++;
    if (fillById(`role-${idx}`, exp.role)) filledCount++;
    if (fillById(`activitiesPerformed-${idx}`, exp.description)) filledCount++;
  });

  // ---------- Formação acadêmica ----------
  // course-autocomplete e institution-autocomplete são 1-based (i = idx + 1)
  // education-level e formation são 0-based (idx)
  for (let idx = 0; idx < education.length; idx++) {
    const edu = education[idx];
    const i = idx + 1;

    const courseName = edu.field_of_study ?? edu.degree;
    if (fillById(`course-autocomplete-${i}`, courseName)) filledCount++;
    if (fillById(`institution-autocomplete-${i}`, edu.institution)) filledCount++;

    if (edu.degree_level) {
      const levelFilled = await fillGupyCombobox(`education-level-${idx}`, edu.degree_level);
      if (levelFilled) filledCount++;

      // formation-{idx} só existe no DOM após tertiary ser selecionado com sucesso
      if (levelFilled && edu.degree_level === 'tertiary' && edu.degree_sub_level) {
        const formationInput = await waitForElement(`#formation-${idx}`);
        if (formationInput && await fillGupyCombobox(`formation-${idx}`, edu.degree_sub_level)) {
          filledCount++;
        }
      }
    }

    if (edu.education_status) {
      if (await fillGupyCombobox(`conclusion-status-${idx}`, edu.education_status)) filledCount++;
    }
  }

  // ---------- Idiomas (combobox — sequencial, índice começa em 1) ----------
  for (let idx = 0; idx < languages.length; idx++) {
    const lang = languages[idx];
    const i = idx + 1;
    if (await fillGupyCombobox(`languageName-${i}`, lang.language)) filledCount++;
    if (await fillGupyCombobox(`languageLevel-${i}`, GUPY_LEVEL_KEY[lang.level])) filledCount++;
  }

  // ---------- Conquistas (combobox — sequencial, índice começa em 1) ----------
  for (let idx = 0; idx < certificates.length; idx++) {
    const cert = certificates[idx];
    const i = idx + 1;
    if (await fillGupyCombobox(`achievementsOptions-${i}`, GUPY_ACHIEVEMENT_KEY[cert.achievement_type])) filledCount++;
    if (fillById(`achievement-title-${idx}`, cert.course_name)) filledCount++;
    if (fillById(`achievementDescription-${i}`, cert.description)) filledCount++;
  }

  // ---------- Fallback genérico para os campos ainda não mapeados por id ----------
  filledCount += fallbackByLabelOrPlaceholder(resume);

  return filledCount;
}

/**
 * Fallback: percorre inputs/textareas vazios e tenta casar com nome/email/phone/resumo
 * via label/placeholder/aria-label. Útil enquanto não conhecemos o id de todos os campos.
 */
function fallbackByLabelOrPlaceholder(resume: FullResume): number {
  const inputs = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
    'input:not([type="hidden"]):not([type="submit"]):not([type="radio"]):not([type="checkbox"]), textarea'
  );

  const aliases: Record<string, string[]> = {
    full_name: ['nome', 'name'],
    email: ['email'],
    phone: ['telefone', 'celular', 'phone'],
    summary: ['resumo', 'objetivo', 'about'],
  };

  let count = 0;

  inputs.forEach((input) => {
    if (input.value) return; // já preenchido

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

    for (const [key, keyAliases] of Object.entries(aliases)) {
      const value = getValueFromResume(resume, key);
      if (!value) continue;

      if (keyAliases.some((alias) => hints.some((h) => h.includes(alias)))) {
        fillField(input, value);
        count++;
        return;
      }
    }
  });

  return count;
}
