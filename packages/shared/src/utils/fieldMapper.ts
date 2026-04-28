import type { FullResume } from '../types/resume.types';

// ============================================================
// Dicionário de mapeamento de campos
// ============================================================

/**
 * Mapeia chaves de dados do currículo para possíveis nomes de campos
 * encontrados em formulários de vagas (português e inglês).
 *
 * Cada chave corresponde a um caminho nos dados do FullResume.
 * Os valores são arrays de strings (lowercase, sem acentos) usados
 * para matching contra atributos name, placeholder, label, aria-label.
 */
export const fieldMappingDictionary: Record<string, string[]> = {
  // Dados pessoais
  full_name: ['nome completo', 'full name', 'fullname', 'nome_completo'],
  first_name: ['nome', 'first name', 'firstname', 'primeiro nome'],
  last_name: ['sobrenome', 'last name', 'lastname', 'surname', 'ultimo nome'],
  email: ['email', 'e-mail', 'endereco de email', 'email address'],
  phone: ['telefone', 'phone', 'celular', 'mobile', 'tel', 'whatsapp', 'numero de telefone'],
  birth_date: ['data de nascimento', 'birth date', 'birthdate', 'nascimento', 'date of birth', 'dob'],
  cpf: ['cpf', 'documento', 'document'],
  gender: ['sexo', 'genero', 'gender'],
  marital_status: ['estado civil', 'marital status', 'marital'],
  cep: ['cep', 'codigo postal', 'postal code', 'zip code', 'zip'],
  street: ['endereco', 'logradouro', 'rua', 'street', 'address', 'address line 1'],
  address_number: ['numero', 'number', 'address number'],
  complement: ['complemento', 'complement', 'address line 2'],
  neighborhood: ['bairro', 'neighborhood', 'district'],
  city: ['cidade', 'city', 'localidade'],
  state: ['estado', 'state', 'uf'],
  country: ['pais', 'country', 'nacionalidade'],
  linkedin_url: ['linkedin', 'perfil linkedin', 'linkedin url', 'linkedin profile'],

  // Resumo profissional
  summary: ['resumo', 'resumo profissional', 'objetivo', 'objetivo profissional', 'summary',
    'about', 'about me', 'sobre', 'sobre voce', 'descricao', 'professional summary'],

  // Experiência (primeira experiência como fallback)
  company: ['empresa', 'company', 'organizacao', 'organization', 'empregador', 'employer'],
  role: ['cargo', 'role', 'funcao', 'titulo', 'title', 'job title', 'position', 'posicao'],
  experience_description: ['descricao da experiencia', 'job description', 'atividades',
    'responsabilidades', 'responsibilities', 'description'],
  start_date: ['data de inicio', 'start date', 'data inicio', 'inicio', 'de'],
  end_date: ['data de termino', 'end date', 'data fim', 'termino', 'ate'],
  salary: ['salario', 'salary', 'remuneracao', 'pretensao salarial'],

  // Educação (primeira como fallback)
  institution: ['instituicao', 'institution', 'escola', 'universidade', 'faculdade', 'school', 'university'],
  degree_level: ['nivel de formacao', 'nivel', 'grau', 'degree', 'formacao', 'level'],
  course_name: ['nome do curso', 'curso', 'course', 'course name', 'area de estudo', 'field of study', 'field'],

  // Habilidades
  skills: ['habilidades', 'skills', 'competencias', 'conhecimentos', 'tecnologias', 'technologies'],
  languages: ['idiomas', 'languages', 'idioma', 'language'],
};

// ============================================================
// Utilitários de normalização
// ============================================================

/**
 * Remove acentos e converte para lowercase.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// ============================================================
// Motor de detecção e preenchimento
// ============================================================

export interface FieldMatch {
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  fieldKey: string;
  confidence: number; // 0-1
}

/**
 * Identifica campos de formulário na página e retorna matches
 * com base no dicionário de mapeamento.
 */
export function detectFormFields(root: Document | HTMLElement = document): FieldMatch[] {
  const inputs = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    'input, textarea, select'
  );

  const matches: FieldMatch[] = [];

  inputs.forEach((element) => {
    // Coletar todos os textos associados ao campo
    const hints: string[] = [];

    if (element.name) hints.push(normalizeText(element.name));
    if ('placeholder' in element && element.placeholder) {
      hints.push(normalizeText(element.placeholder));
    }
    if (element.id) hints.push(normalizeText(element.id));
    if (element.getAttribute('aria-label')) {
      hints.push(normalizeText(element.getAttribute('aria-label')!));
    }

    // Procurar label associado
    const labelElement = element.id
      ? root.querySelector<HTMLLabelElement>(`label[for="${element.id}"]`)
      : null;
    if (labelElement?.textContent) {
      hints.push(normalizeText(labelElement.textContent));
    }

    // Tentar match com o dicionário
    for (const [fieldKey, aliases] of Object.entries(fieldMappingDictionary)) {
      for (const alias of aliases) {
        const normalizedAlias = normalizeText(alias);
        for (const hint of hints) {
          if (hint.includes(normalizedAlias) || normalizedAlias.includes(hint)) {
            matches.push({
              element,
              fieldKey,
              confidence: hint === normalizedAlias ? 1.0 : 0.7,
            });
            return; // Um match por campo é suficiente
          }
        }
      }
    }
  });

  return matches;
}

/**
 * Extrai o valor correspondente a um fieldKey do currículo completo.
 * Para campos simples, retorna string. Para campos de array (experiences, education),
 * retorna o primeiro item como fallback.
 */
export function getValueFromResume(resume: FullResume, fieldKey: string): string | null {
  const { profile, summary, experiences, education, skills, languages } = resume;

  // Mapeamento direto — perfil
  const profileMap: Record<string, string | null | undefined> = {
    full_name: profile.full_name,
    first_name: profile.first_name,
    last_name: profile.last_name,
    email: profile.email,
    phone: profile.phone,
    birth_date: profile.birth_date,
    cpf: profile.cpf,
    gender: profile.gender,
    marital_status: profile.marital_status,
    cep: profile.cep,
    street: profile.street,
    address_number: profile.address_number,
    complement: profile.complement,
    neighborhood: profile.neighborhood,
    city: profile.city,
    state: profile.state,
    country: profile.country,
    linkedin_url: profile.linkedin_url,
  };

  if (fieldKey in profileMap) {
    return profileMap[fieldKey] ?? null;
  }

  // Resumo
  if (fieldKey === 'summary') {
    return summary?.summary ?? null;
  }

  // Experiências (primeira como fallback)
  const firstExp = experiences[0];
  if (firstExp) {
    const expMap: Record<string, string | null | undefined> = {
      company: firstExp.company,
      role: firstExp.role,
      experience_description: firstExp.description,
      start_date: firstExp.start_date,
      end_date: firstExp.end_date,
      salary: firstExp.salary != null ? String(firstExp.salary) : null,
    };
    if (fieldKey in expMap) return expMap[fieldKey] ?? null;
  }

  // Educação (primeira como fallback)
  const firstEdu = education[0];
  if (firstEdu) {
    const eduMap: Record<string, string | null | undefined> = {
      institution: firstEdu.institution,
      degree_level: firstEdu.degree_level,
      course_name: firstEdu.field_of_study,
    };
    if (fieldKey in eduMap) return eduMap[fieldKey] ?? null;
  }

  // Skills — concatena como string
  if (fieldKey === 'skills' && skills.length > 0) {
    return skills.map((s) => s.name).join(', ');
  }

  // Languages — concatena como string ("Inglês (Avançado), Espanhol (Básico)")
  if (fieldKey === 'languages' && languages.length > 0) {
    return languages.map((l) => `${l.language} (${l.level})`).join(', ');
  }

  return null;
}

/**
 * Preenche um campo do formulário e dispara eventos de input/change
 * para compatibilidade com frameworks reativos (React, Vue, Angular).
 */
export function fillField(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string
): void {
  // Usar o setter nativo do prototype para garantir que React reconheça a mudança
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  )?.set;

  const nativeTextAreaValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value'
  )?.set;

  if (element instanceof HTMLInputElement && nativeInputValueSetter) {
    nativeInputValueSetter.call(element, value);
  } else if (element instanceof HTMLTextAreaElement && nativeTextAreaValueSetter) {
    nativeTextAreaValueSetter.call(element, value);
  } else {
    element.value = value;
  }

  // Disparar eventos para compatibilidade com frameworks reativos
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
  element.dispatchEvent(new Event('blur', { bubbles: true }));
}

/**
 * Função principal de autofill — detecta campos e preenche com os dados do currículo.
 * Retorna o número de campos preenchidos com sucesso.
 */
export function autofillForm(resume: FullResume, root: Document | HTMLElement = document): number {
  const matches = detectFormFields(root);
  let filledCount = 0;

  for (const match of matches) {
    const value = getValueFromResume(resume, match.fieldKey);
    if (value) {
      fillField(match.element, value);
      filledCount++;
    }
  }

  return filledCount;
}
