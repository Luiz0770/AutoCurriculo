# Gupy Languages Combobox Autofill — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar autofill de idiomas no portal Gupy via combobox (clicar `<li[data-key]>` no dropdown), com UI de dropdown no web app e migração do banco para alinhar enum.

**Architecture:** Migração do Postgres remove `nativo` e limpa `languages`. Constantes Gupy em `packages/shared` para reuso entre web e extensão. Helper async `fillGupyCombobox` isolado em `apps/extension/src/content/adapters/gupy-combobox.ts`. `gupyAdapter` vira async e itera idiomas chamando o helper para nome e nível.

**Tech Stack:** TypeScript, React, Supabase Postgres, Chrome Extension Manifest v3, Vite

---

### Task 1: Migração do banco (Supabase MCP)

**Files:**
- Migration via `mcp__supabase__apply_migration`

- [ ] **Step 1: Aplicar a migração**

Usar `mcp__supabase__apply_migration` com:
- `name`: `gupy_languages_alignment`
- `query`:

```sql
-- Limpa dados antigos (texto livre incompatível com as keys da Gupy)
DELETE FROM languages;

-- Renomeia o enum atual para permitir alteração
ALTER TYPE language_level_type RENAME TO language_level_type_old;

-- Cria o enum novo, sem 'nativo'
CREATE TYPE language_level_type AS ENUM (
  'basico', 'intermediario', 'avancado', 'fluente'
);

-- Migra a coluna para o novo tipo
ALTER TABLE languages
  ALTER COLUMN level TYPE language_level_type
  USING level::text::language_level_type;

-- Drop do tipo antigo
DROP TYPE language_level_type_old;
```

- [ ] **Step 2: Validar o enum**

Usar `mcp__supabase__execute_sql` com:
```sql
SELECT enum_range(NULL::language_level_type);
```
Expected: retorno contendo `{basico,intermediario,avancado,fluente}` (4 valores, sem `nativo`).

- [ ] **Step 3: Validar tabela vazia**

Usar `mcp__supabase__execute_sql` com:
```sql
SELECT count(*) AS total FROM languages;
```
Expected: `total = 0`.

- [ ] **Step 4: Verificar advisors**

Usar `mcp__supabase__get_advisors` com `type: "security"` e depois com `type: "performance"`.
Expected: nenhum advisor novo introduzido pela migração.

(Migrações Supabase ficam versionadas no projeto remoto; nada é commitado no git para essa task.)

---

### Task 2: Atualizar tipo `LanguageLevel`

**Files:**
- Modify: `packages/shared/src/types/resume.types.ts:32-37`

- [ ] **Step 1: Remover `'nativo'` do tipo `LanguageLevel`**

Localizar:
```ts
export type LanguageLevel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'fluente'
  | 'nativo';
```

Substituir por:
```ts
export type LanguageLevel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'fluente';
```

- [ ] **Step 2: Build do pacote shared**

```bash
pnpm build:shared
```
Expected: build conclui sem erros.

- [ ] **Step 3: Commit**

```bash
git add packages/shared/src/types/resume.types.ts
git commit -m "feat: remove nivel 'nativo' do enum LanguageLevel para alinhar com Gupy"
```

---

### Task 3: Criar constantes Gupy em `shared`

**Files:**
- Create: `packages/shared/src/constants/languages.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: Criar `packages/shared/src/constants/languages.ts`**

Conteúdo completo do arquivo:
```ts
import type { LanguageLevel } from '../types/resume.types';

/**
 * 33 idiomas suportados pela Gupy. O `key` bate exatamente com o
 * atributo `data-key` do <li> no dropdown da Gupy e é o que armazenamos
 * na coluna `languages.language`. O `label` é só apresentação (pt-BR).
 *
 * Notas de grafia (sic):
 *   - 'japonese' (e não 'japanese') é a chave real da Gupy.
 *   - 'uzbekistan' (e não 'uzbek') é a chave real da Gupy.
 * Português NÃO está na lista — Gupy não oferece pt-BR como idioma adicionável.
 */
export const GUPY_LANGUAGE_OPTIONS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'arabic',         label: 'Árabe' },
  { key: 'bengali',        label: 'Bengali' },
  { key: 'kazakh',         label: 'Cazaque' },
  { key: 'chinese',        label: 'Chinês' },
  { key: 'korean',         label: 'Coreano' },
  { key: 'haitian_creole', label: 'Crioulo Haitiano' },
  { key: 'kurdish',        label: 'Curdo' },
  { key: 'spanish',        label: 'Espanhol' },
  { key: 'french',         label: 'Francês' },
  { key: 'greek',          label: 'Grego' },
  { key: 'hindi',          label: 'Hindi' },
  { key: 'hungarian',      label: 'Húngaro' },
  { key: 'english',        label: 'Inglês' },
  { key: 'italian',        label: 'Italiano' },
  { key: 'japonese',       label: 'Japonês' },
  { key: 'javanese',       label: 'Javanês' },
  { key: 'lahnda',         label: 'Lahnda' },
  { key: 'malay',          label: 'Malaio' },
  { key: 'dutch',          label: 'Holandês' },
  { key: 'nepali',         label: 'Nepalês' },
  { key: 'persian',        label: 'Persa' },
  { key: 'polish',         label: 'Polonês' },
  { key: 'romanian',       label: 'Romeno' },
  { key: 'russian',        label: 'Russo' },
  { key: 'serbo_croatian', label: 'Servo-Croata' },
  { key: 'somali',         label: 'Somali' },
  { key: 'swedish',        label: 'Sueco' },
  { key: 'thai',           label: 'Tailandês' },
  { key: 'czech',          label: 'Tcheco' },
  { key: 'turkish',        label: 'Turco' },
  { key: 'ukrainian',      label: 'Ucraniano' },
  { key: 'uzbekistan',     label: 'Uzbeque' },
  { key: 'vietnamese',     label: 'Vietnamita' },
];

/** Lookup label-por-key (UI: lista de idiomas cadastrados). */
export const GUPY_LANGUAGE_LABEL: Record<string, string> = Object.fromEntries(
  GUPY_LANGUAGE_OPTIONS.map((o) => [o.key, o.label]),
);

/** Mapeia o nível em pt-BR (enum do banco) para o `data-key` da Gupy. */
export const GUPY_LEVEL_KEY: Record<LanguageLevel, string> = {
  basico: 'basic',
  intermediario: 'intermediate',
  avancado: 'advanced',
  fluente: 'fluent',
};
```

- [ ] **Step 2: Adicionar exports em `packages/shared/src/index.ts`**

Acrescentar ao final do arquivo:
```ts
export {
  GUPY_LANGUAGE_OPTIONS,
  GUPY_LANGUAGE_LABEL,
  GUPY_LEVEL_KEY,
} from './constants/languages';
```

- [ ] **Step 3: Build do pacote shared**

```bash
pnpm build:shared
```
Expected: build conclui sem erros.

- [ ] **Step 4: Commit**

```bash
git add packages/shared/src/constants/languages.ts packages/shared/src/index.ts
git commit -m "feat: adiciona constantes de idiomas Gupy (33 keys + labels pt-BR + level map)"
```

---

### Task 4: Atualizar UI de Idiomas no `SkillsPage`

**Files:**
- Modify: `apps/web/src/pages/SkillsPage.tsx`

- [ ] **Step 1: Adicionar imports das constantes**

Localizar (próximo ao topo, ~linha 15):
```ts
import type {
  Language,
  Certificate,
  Skill,
  LanguageLevel,
} from '@autocurriculo/shared';
```

Substituir por:
```ts
import type {
  Language,
  Certificate,
  Skill,
  LanguageLevel,
} from '@autocurriculo/shared';
import { GUPY_LANGUAGE_OPTIONS, GUPY_LANGUAGE_LABEL } from '@autocurriculo/shared';
```

- [ ] **Step 2: Remover `nativo` de `LANGUAGE_LEVEL_OPTIONS`**

Localizar (~linha 22-28):
```ts
const LANGUAGE_LEVEL_OPTIONS: { value: LanguageLevel; label: string }[] = [
  { value: 'basico', label: 'Básico' },
  { value: 'intermediario', label: 'Intermediário' },
  { value: 'avancado', label: 'Avançado' },
  { value: 'fluente', label: 'Fluente' },
  { value: 'nativo', label: 'Nativo' },
];
```

Substituir por:
```ts
const LANGUAGE_LEVEL_OPTIONS: { value: LanguageLevel; label: string }[] = [
  { value: 'basico', label: 'Básico' },
  { value: 'intermediario', label: 'Intermediário' },
  { value: 'avancado', label: 'Avançado' },
  { value: 'fluente', label: 'Fluente' },
];
```

- [ ] **Step 3: Renomear `langInput` para `langKey`**

Localizar (~linha 44):
```ts
  const [langInput, setLangInput] = useState('');
```

Substituir por:
```ts
  const [langKey, setLangKey] = useState<string>('');
```

- [ ] **Step 4: Atualizar `handleAddLanguage` para usar `langKey` e bloquear duplicatas**

Localizar (~linha 92-104):
```ts
  async function handleAddLanguage(e: React.FormEvent) {
    e.preventDefault();
    if (!langInput.trim()) return;
    try {
      await createLanguage({ language: langInput.trim(), level: langLevel });
      setLangInput('');
      setLangLevel('intermediario');
      await reloadAll();
      setMessage({ type: 'success', text: 'Idioma adicionado.' });
    } catch (err) {
      showError(err);
    }
  }
```

Substituir por:
```ts
  async function handleAddLanguage(e: React.FormEvent) {
    e.preventDefault();
    if (!langKey) return;
    if (languages.some((l) => l.language === langKey)) {
      setMessage({ type: 'error', text: 'Esse idioma já está cadastrado.' });
      return;
    }
    try {
      await createLanguage({ language: langKey, level: langLevel });
      setLangKey('');
      setLangLevel('intermediario');
      await reloadAll();
      setMessage({ type: 'success', text: 'Idioma adicionado.' });
    } catch (err) {
      showError(err);
    }
  }
```

- [ ] **Step 5: Substituir `<input>` por `<select>` no formulário de idioma**

Localizar (~linha 232-242):
```tsx
                <div className="md:col-span-2">
                  <label htmlFor="lang_input" className="label">Idioma</label>
                  <input
                    id="lang_input"
                    type="text"
                    value={langInput}
                    onChange={(e) => setLangInput(e.target.value)}
                    placeholder="Ex: Inglês"
                    className="input-field"
                  />
                </div>
```

Substituir por:
```tsx
                <div className="md:col-span-2">
                  <label htmlFor="lang_select" className="label">Idioma</label>
                  <select
                    id="lang_select"
                    value={langKey}
                    onChange={(e) => setLangKey(e.target.value)}
                    className="input-field"
                    required
                  >
                    <option value="" disabled>Selecione um idioma…</option>
                    {GUPY_LANGUAGE_OPTIONS.map((o) => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>
                </div>
```

- [ ] **Step 6: Renderizar label em vez de key na lista**

Localizar (~linha 272):
```tsx
                      <span className="text-dark-100 font-medium">{l.language}</span>
```

Substituir por:
```tsx
                      <span className="text-dark-100 font-medium">
                        {GUPY_LANGUAGE_LABEL[l.language] ?? l.language}
                      </span>
```

- [ ] **Step 7: Build do web app**

```bash
pnpm build:web
```
Expected: build conclui sem erros de tipo.

- [ ] **Step 8: Commit**

```bash
git add apps/web/src/pages/SkillsPage.tsx
git commit -m "feat: dropdown de idiomas no SkillsPage com 33 keys da Gupy"
```

---

### Task 5: Criar helper `gupy-combobox.ts`

**Files:**
- Create: `apps/extension/src/content/adapters/gupy-combobox.ts`

- [ ] **Step 1: Criar o arquivo com o helper**

Conteúdo completo:
```ts
/**
 * Helper para preencher comboboxes (autocomplete customizado) da Gupy.
 *
 * O DOM da Gupy renderiza o dropdown só depois que o input recebe foco/click.
 * Os <li> do dropdown têm um atributo `data-key` que identifica a opção.
 * Apenas digitar texto no input NÃO salva o valor — é obrigatório clicar no <li>.
 */

const DROPDOWN_TIMEOUT_MS = 2000;
const POLL_INTERVAL_MS = 50;

/** Espera o seletor aparecer no DOM ou resolve com `null` após o timeout. */
function waitForElement<T extends Element>(
  selector: string,
  timeoutMs: number = DROPDOWN_TIMEOUT_MS,
): Promise<T | null> {
  const existing = document.querySelector<T>(selector);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve) => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      const el = document.querySelector<T>(selector);
      if (el) {
        window.clearInterval(interval);
        resolve(el);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(interval);
        resolve(null);
      }
    }, POLL_INTERVAL_MS);
  });
}

/**
 * Abre o combobox identificado por `inputId`, clica no <li data-key={dataKey}>
 * que aparece no dropdown e valida que a seleção foi aplicada.
 *
 * Retorna `true` somente se o <li> foi encontrado e clicado, e o dropdown
 * fechou + o input ficou populado (sinal de que a Gupy aceitou a seleção).
 */
export async function fillGupyCombobox(
  inputId: string,
  dataKey: string,
): Promise<boolean> {
  const input = document.getElementById(inputId);
  if (!(input instanceof HTMLInputElement)) return false;

  // 1. Abre o dropdown — alguns comboboxes React reagem a focus, outros a click.
  input.focus();
  input.click();

  // 2. Espera o <li[data-key]> renderizar.
  const liSelector = `li[data-key="${CSS.escape(dataKey)}"]`;
  const li = await waitForElement<HTMLLIElement>(liSelector);
  if (!li) {
    input.blur();
    return false;
  }

  // 3. Clica na opção.
  li.click();

  // 4. Validação: o <li> some do DOM (dropdown fechou) e input está populado.
  const stillThere = document.querySelector(liSelector);
  const accepted = !stillThere && input.value.trim().length > 0;

  input.blur();
  return accepted;
}
```

- [ ] **Step 2: Build da extensão**

```bash
pnpm build:extension
```
Expected: build conclui sem erros (o arquivo compila isolado, não é importado em lugar nenhum ainda).

- [ ] **Step 3: Commit**

```bash
git add apps/extension/src/content/adapters/gupy-combobox.ts
git commit -m "feat: adiciona helper fillGupyCombobox para autocompletes customizados da Gupy"
```

---

### Task 6: Integrar idiomas no `gupyAdapter` e atualizar caller

**Files:**
- Modify: `apps/extension/src/content/adapters/gupy.ts`
- Modify: `apps/extension/src/content/index.ts:59`

- [ ] **Step 1: Adicionar imports no `gupy.ts`**

Localizar (linhas 9-10):
```ts
import { fillField, normalizeText, getValueFromResume } from '@autocurriculo/shared';
import type { FullResume, Gender } from '@autocurriculo/shared';
```

Substituir por:
```ts
import { fillField, normalizeText, getValueFromResume, GUPY_LEVEL_KEY } from '@autocurriculo/shared';
import type { FullResume, Gender } from '@autocurriculo/shared';
import { fillGupyCombobox } from './gupy-combobox';
```

- [ ] **Step 2: Tornar `gupyAdapter` async e adicionar loop de idiomas**

Localizar (linhas 60-93 — a função `gupyAdapter` inteira):
```ts
export function gupyAdapter(resume: FullResume): number {
  let filledCount = 0;
  const { profile, experiences, education } = resume;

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

  // ---------- Formação acadêmica (índice começa em 1) ----------
  education.forEach((edu, idx) => {
    const i = idx + 1;
    const courseName = edu.field_of_study ?? edu.degree;
    if (fillById(`course-autocomplete-${i}`, courseName)) filledCount++;
    if (fillById(`institution-autocomplete-${i}`, edu.institution)) filledCount++;
  });

  // ---------- Fallback genérico para os campos ainda não mapeados por id ----------
  filledCount += fallbackByLabelOrPlaceholder(resume);

  return filledCount;
}
```

Substituir por:
```ts
export async function gupyAdapter(resume: FullResume): Promise<number> {
  let filledCount = 0;
  const { profile, experiences, education, languages } = resume;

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

  // ---------- Formação acadêmica (índice começa em 1) ----------
  education.forEach((edu, idx) => {
    const i = idx + 1;
    const courseName = edu.field_of_study ?? edu.degree;
    if (fillById(`course-autocomplete-${i}`, courseName)) filledCount++;
    if (fillById(`institution-autocomplete-${i}`, edu.institution)) filledCount++;
  });

  // ---------- Idiomas (combobox — sequencial, índice começa em 1) ----------
  for (let idx = 0; idx < languages.length; idx++) {
    const lang = languages[idx];
    const i = idx + 1;
    if (await fillGupyCombobox(`languageName-${i}`, lang.language)) filledCount++;
    if (await fillGupyCombobox(`languageLevel-${i}`, GUPY_LEVEL_KEY[lang.level])) filledCount++;
  }

  // ---------- Fallback genérico para os campos ainda não mapeados por id ----------
  filledCount += fallbackByLabelOrPlaceholder(resume);

  return filledCount;
}
```

- [ ] **Step 3: Atualizar o call-site em `content/index.ts`**

Localizar (linha 59):
```ts
    let filledCount = adapter(resume);
```

Substituir por:
```ts
    let filledCount = await adapter(resume);
```

- [ ] **Step 4: Build da extensão**

```bash
pnpm build:extension
```
Expected: build conclui sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add apps/extension/src/content/adapters/gupy.ts apps/extension/src/content/index.ts
git commit -m "feat: integra autofill de idiomas no gupyAdapter via combobox helper"
```

---

### Task 7: Validação manual end-to-end

**Files:** N/A (manual)

- [ ] **Step 1: Build completo**

```bash
pnpm build:shared && pnpm build:web && pnpm build:extension
```
Expected: 3 builds verdes em sequência.

- [ ] **Step 2: Validar web app**

1. Rodar `pnpm dev:web`
2. Login na conta de dev e abrir `/skills` → aba **Idiomas**
3. Confirmar que o `<select>` lista os 33 idiomas (ordenados como em `GUPY_LANGUAGE_OPTIONS`).
4. Adicionar:
   - **Inglês** com nível **Avançado**
   - **Espanhol** com nível **Intermediário**
5. No Supabase Studio, verificar a tabela `languages`:
   ```sql
   SELECT language, level FROM languages ORDER BY created_at;
   ```
   Expected: 2 linhas, `('english','avancado')` e `('spanish','intermediario')`.
6. Tentar adicionar **Inglês** novamente. Expected: mensagem "Esse idioma já está cadastrado."
7. Confirmar que o seletor de **Nível** tem só 4 opções (sem **Nativo**).

- [ ] **Step 3: Validar extensão na Gupy**

1. `chrome://extensions` → "Load unpacked" apontando para `apps/extension/dist/`
2. Login na extensão.
3. Abrir uma vaga real `*.gupy.io` que peça idiomas.
4. Na seção de idiomas da Gupy, clicar em "Adicionar idioma" 2 vezes para criar `languageName-1`, `languageLevel-1`, `languageName-2`, `languageLevel-2`.
5. No popup da extensão, clicar **Autofill**.
6. Expected:
   - `languageName-1` mostra "Inglês"; `languageLevel-1` mostra "Avançado"
   - `languageName-2` mostra "Espanhol"; `languageLevel-2` mostra "Intermediário"
7. No DevTools, console:
   ```js
   document.getElementById('languageName-1').value
   document.getElementById('languageLevel-1').value
   ```
   Expected: ambos com strings não-vazias.

- [ ] **Step 4: Validar caso negativo**

1. Editar manualmente uma linha na tabela `languages` para `language = 'klingon'` (key inexistente).
2. Recarregar a vaga e clicar Autofill.
3. Expected:
   - `languageName-N` correspondente fica vazio (combobox não encontrou `<li[data-key="klingon"]>`)
   - Outros idiomas válidos continuam preenchidos normalmente
   - Nenhum erro no console
4. Reverter o registro inválido.

- [ ] **Step 5: Reportar resultado**

Confirmar com o usuário se tudo passou. Se houver falha em algum step, retornar à task correspondente.
