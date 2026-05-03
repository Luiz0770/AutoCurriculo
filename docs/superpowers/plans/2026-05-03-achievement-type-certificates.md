# Achievement Type em Certificados — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar o campo `achievement_type` à tabela `certificates`, expor um dropdown na aba "Certificados" do web app e configurar autofill do combobox `achievementsOptions-N` no portal Gupy.

**Architecture:** Migration Supabase cria o enum Postgres e adiciona a coluna; o shared package recebe o type alias TypeScript; o web app consome o tipo no formulário e na lista; o adapter Gupy itera sequencialmente pelos certificados usando `fillGupyCombobox`.

**Tech Stack:** Supabase MCP, TypeScript type aliases, React useState, `fillGupyCombobox` (gupy-combobox.ts), pnpm monorepo.

---

## Mapa de arquivos

| Arquivo | Ação | O que muda |
|---|---|---|
| Supabase (via MCP) | Migração | Novo enum `achievement_type` + coluna em `certificates` |
| `packages/shared/src/types/resume.types.ts` | Modificar | Tipo `AchievementType`, campo em `Certificate`, enum em `Database` |
| `packages/shared/src/index.ts` | Modificar | Export de `AchievementType` |
| `apps/web/src/pages/SkillsPage.tsx` | Modificar | Constantes, estado, select no form, label na lista |
| `apps/extension/src/content/adapters/gupy.ts` | Modificar | Map `GUPY_ACHIEVEMENT_KEY`, desestruturação, loop de conquistas |
| `apps/extension/src/content/adapters/GUPY.md` | Modificar | Documentar `achievementsOptions-{N}` |

---

## Task 1: Migração Supabase

**Files:**
- Supabase cloud (via `mcp__supabase__apply_migration`)

- [ ] **Step 1.1: Aplicar a migration**

Usar a tool `mcp__supabase__apply_migration` com o seguinte SQL:

```sql
CREATE TYPE achievement_type AS ENUM (
  'certificates',
  'courses',
  'acknowledgements',
  'volunteer_work'
);

ALTER TABLE certificates
  ADD COLUMN achievement_type achievement_type NOT NULL DEFAULT 'certificates';
```

Nome sugerido para a migration: `add_achievement_type_to_certificates`

- [ ] **Step 1.2: Verificar que a coluna existe**

Usar `mcp__supabase__list_tables` ou `mcp__supabase__execute_sql` para confirmar:

```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'certificates' AND column_name = 'achievement_type';
```

Resultado esperado: 1 linha com `data_type = USER-DEFINED` e `column_default = 'certificates'::achievement_type`.

- [ ] **Step 1.3: Commit**

```bash
git add -A
git commit -m "feat: adiciona enum achievement_type e coluna em certificates"
```

---

## Task 2: Tipos TypeScript no shared package

**Files:**
- Modify: `packages/shared/src/types/resume.types.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 2.1: Adicionar o type alias `AchievementType`**

Em `packages/shared/src/types/resume.types.ts`, após a linha:
```ts
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
```

Adicionar:
```ts

export type AchievementType =
  | 'certificates'
  | 'courses'
  | 'acknowledgements'
  | 'volunteer_work';
```

- [ ] **Step 2.2: Adicionar o campo `achievement_type` ao tipo `Certificate`**

Localizar o tipo `Certificate` (campo `description` é o último campo antes de `created_at`). Substituir:

```ts
/** Certificado/curso complementar */
export type Certificate = {
  id: string;
  user_id: string;
  course_name: string;
  institution: string;
  duration?: string | null;
  description?: string | null;
  created_at: string;
  updated_at: string;
}
```

Por:

```ts
/** Certificado/curso complementar */
export type Certificate = {
  id: string;
  user_id: string;
  course_name: string;
  institution: string;
  duration?: string | null;
  description?: string | null;
  achievement_type: AchievementType;
  created_at: string;
  updated_at: string;
}
```

- [ ] **Step 2.3: Registrar o enum no tipo `Database`**

Localizar o bloco `Enums` em `Database`. Substituir:

```ts
    Enums: {
      gender_type: Gender;
      marital_status_type: MaritalStatus;
      degree_level_type: DegreeLevel;
      language_level_type: LanguageLevel;
      skill_level: SkillLevel;
    };
```

Por:

```ts
    Enums: {
      gender_type: Gender;
      marital_status_type: MaritalStatus;
      degree_level_type: DegreeLevel;
      language_level_type: LanguageLevel;
      skill_level: SkillLevel;
      achievement_type: AchievementType;
    };
```

- [ ] **Step 2.4: Exportar `AchievementType` pelo barrel**

Em `packages/shared/src/index.ts`, dentro do bloco `export type { ... } from './types/resume.types'`, adicionar `AchievementType` após `SkillLevel`:

```ts
export type {
  UserProfile,
  UserProfileInsert,
  UserProfileUpdate,
  ResumeSummary,
  Experience,
  ExperienceInsert,
  ExperienceUpdate,
  Education,
  EducationInsert,
  EducationUpdate,
  Skill,
  SkillInsert,
  SkillUpdate,
  Language,
  LanguageInsert,
  LanguageUpdate,
  Certificate,
  CertificateInsert,
  CertificateUpdate,
  FullResume,
  Database,
  Gender,
  MaritalStatus,
  DegreeLevel,
  LanguageLevel,
  SkillLevel,
  AchievementType,
} from './types/resume.types';
```

- [ ] **Step 2.5: Build shared para validar**

```bash
pnpm build:shared
```

Esperado: saída sem erros TypeScript, `packages/shared/dist/` atualizado.

- [ ] **Step 2.6: Commit**

```bash
git add packages/shared/src/types/resume.types.ts packages/shared/src/index.ts
git commit -m "feat: adiciona AchievementType ao shared package"
```

---

## Task 3: Web App — Dropdown e lista de certificados

**Files:**
- Modify: `apps/web/src/pages/SkillsPage.tsx`

- [ ] **Step 3.1: Adicionar `AchievementType` ao import de tipos**

Localizar o bloco de imports de tipos do shared (linhas com `Language`, `Certificate`, etc.). Substituir:

```ts
import type {
  Language,
  Certificate,
  Skill,
  LanguageLevel,
} from '@autocurriculo/shared';
```

Por:

```ts
import type {
  Language,
  Certificate,
  Skill,
  LanguageLevel,
  AchievementType,
} from '@autocurriculo/shared';
```

- [ ] **Step 3.2: Adicionar constantes de opções de tipo**

Após o bloco `LANGUAGE_LEVEL_LABEL` (que termina com `} as Record<LanguageLevel, string>;`), adicionar:

```ts
const ACHIEVEMENT_TYPE_OPTIONS: { value: AchievementType; label: string }[] = [
  { value: 'certificates',     label: 'Certificado' },
  { value: 'courses',          label: 'Cursos' },
  { value: 'acknowledgements', label: 'Reconhecimento' },
  { value: 'volunteer_work',   label: 'Trabalho Voluntário' },
];

const ACHIEVEMENT_TYPE_LABEL: Record<AchievementType, string> = Object.fromEntries(
  ACHIEVEMENT_TYPE_OPTIONS.map((o) => [o.value, o.label])
) as Record<AchievementType, string>;
```

- [ ] **Step 3.3: Adicionar `achievement_type` ao estado do formulário**

Localizar a declaração de `certForm`. Substituir:

```ts
  const [certForm, setCertForm] = useState({
    course_name: '',
    institution: '',
    duration: '',
    description: '',
  });
```

Por:

```ts
  const [certForm, setCertForm] = useState({
    course_name: '',
    institution: '',
    duration: '',
    description: '',
    achievement_type: 'certificates' as AchievementType,
  });
```

- [ ] **Step 3.4: Atualizar `handleAddCertificate` para passar o tipo e resetar corretamente**

Localizar `handleAddCertificate`. Substituir:

```ts
  async function handleAddCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!certForm.course_name.trim() || !certForm.institution.trim()) return;
    try {
      await createCertificate({
        course_name: certForm.course_name.trim(),
        institution: certForm.institution.trim(),
        duration: certForm.duration.trim() || null,
        description: certForm.description.trim() || null,
      });
      setCertForm({ course_name: '', institution: '', duration: '', description: '' });
      await reloadAll();
      setMessage({ type: 'success', text: 'Certificado adicionado.' });
    } catch (err) {
      showError(err);
    }
  }
```

Por:

```ts
  async function handleAddCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!certForm.course_name.trim() || !certForm.institution.trim()) return;
    try {
      await createCertificate({
        course_name: certForm.course_name.trim(),
        institution: certForm.institution.trim(),
        duration: certForm.duration.trim() || null,
        description: certForm.description.trim() || null,
        achievement_type: certForm.achievement_type,
      });
      setCertForm({ course_name: '', institution: '', duration: '', description: '', achievement_type: 'certificates' });
      await reloadAll();
      setMessage({ type: 'success', text: 'Certificado adicionado.' });
    } catch (err) {
      showError(err);
    }
  }
```

- [ ] **Step 3.5: Adicionar `<select>` de Tipo no formulário**

Localizar o `<div>` do campo `cert_duration` no JSX do formulário:

```tsx
                <div>
                  <label htmlFor="cert_duration" className="label">Duração</label>
                  <input
                    id="cert_duration"
                    type="text"
                    value={certForm.duration}
                    onChange={(e) => setCertForm({ ...certForm, duration: e.target.value })}
                    placeholder="Ex: 40 horas"
                    className="input-field"
                  />
                </div>
```

Adicionar o seguinte bloco **imediatamente após** esse `</div>`:

```tsx
                <div>
                  <label htmlFor="cert_type" className="label">Tipo *</label>
                  <select
                    id="cert_type"
                    value={certForm.achievement_type}
                    onChange={(e) => setCertForm({ ...certForm, achievement_type: e.target.value as AchievementType })}
                    className="input-field"
                  >
                    {ACHIEVEMENT_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
```

- [ ] **Step 3.6: Exibir o label do tipo na lista de certificados**

Localizar o trecho que exibe `c.duration` na lista:

```tsx
                        {c.duration && (
                          <p className="text-dark-500 text-sm mt-1">Duração: {c.duration}</p>
                        )}
```

Adicionar o seguinte bloco **imediatamente antes** desse trecho:

```tsx
                        <p className="text-dark-500 text-sm mt-1">
                          {ACHIEVEMENT_TYPE_LABEL[c.achievement_type]}
                        </p>
```

- [ ] **Step 3.7: Build web para validar**

```bash
pnpm build:web
```

Esperado: build sem erros TypeScript em `apps/web/`.

- [ ] **Step 3.8: Commit**

```bash
git add apps/web/src/pages/SkillsPage.tsx
git commit -m "feat: adiciona dropdown achievement_type na aba Certificados"
```

---

## Task 4: Extensão — Autofill `achievementsOptions-N` no adapter Gupy

**Files:**
- Modify: `apps/extension/src/content/adapters/gupy.ts`

- [ ] **Step 4.1: Adicionar `AchievementType` ao import de tipos**

Localizar a linha de import de tipos do shared em `gupy.ts`:

```ts
import type { FullResume, Gender, LanguageLevel } from '@autocurriculo/shared';
```

Substituir por:

```ts
import type { FullResume, Gender, LanguageLevel, AchievementType } from '@autocurriculo/shared';
```

- [ ] **Step 4.2: Adicionar o mapa `GUPY_ACHIEVEMENT_KEY`**

Após o bloco `GUPY_LEVEL_KEY` (que termina com `};`), adicionar:

```ts
/** Mapeia o tipo de conquista (enum do banco) para o `data-key` da Gupy. */
const GUPY_ACHIEVEMENT_KEY: Record<AchievementType, string> = {
  certificates:     'certificates',
  courses:          'courses',
  acknowledgements: 'acknowledgements',
  volunteer_work:   'volunteer_work',
};
```

- [ ] **Step 4.3: Adicionar `certificates` à desestruturação de `resume`**

Localizar a linha:

```ts
  const { profile, experiences, education, languages } = resume;
```

Substituir por:

```ts
  const { profile, experiences, education, languages, certificates } = resume;
```

- [ ] **Step 4.4: Adicionar o loop de conquistas após o loop de idiomas**

Localizar o bloco do loop de idiomas que termina com:

```ts
    if (await fillGupyCombobox(`languageLevel-${i}`, GUPY_LEVEL_KEY[lang.level])) filledCount++;
  }
```

Adicionar o seguinte bloco **imediatamente após** o fechamento desse `for`:

```ts
  // ---------- Conquistas (combobox — sequencial, índice começa em 1) ----------
  for (let idx = 0; idx < certificates.length; idx++) {
    const cert = certificates[idx];
    const i = idx + 1;
    if (await fillGupyCombobox(`achievementsOptions-${i}`, GUPY_ACHIEVEMENT_KEY[cert.achievement_type])) filledCount++;
  }
```

- [ ] **Step 4.5: Build extension para validar**

```bash
pnpm build:extension
```

Esperado: build sem erros TypeScript, `apps/extension/dist/` atualizado, sem chunk separado para o content script.

- [ ] **Step 4.6: Commit**

```bash
git add apps/extension/src/content/adapters/gupy.ts
git commit -m "feat: autofill achievementsOptions-N no adapter Gupy via fillGupyCombobox"
```

---

## Task 5: Documentação — atualizar GUPY.md

**Files:**
- Modify: `apps/extension/src/content/adapters/GUPY.md`

- [ ] **Step 5.1: Adicionar `achievementsOptions` à tabela do Padrão 3**

Localizar a tabela de campos de idioma dentro da seção "Padrão 3":

```markdown
| Campo | `id` do input | Índice |
|---|---|---|
| Nome do idioma | `languageName-{N}` | N = 1, 2, 3, ... |
| Nível do idioma | `languageLevel-{N}` | N = 1, 2, 3, ... |
```

Substituir por:

```markdown
| Campo | `id` do input | Índice |
|---|---|---|
| Nome do idioma | `languageName-{N}` | N = 1, 2, 3, ... |
| Nível do idioma | `languageLevel-{N}` | N = 1, 2, 3, ... |
| Tipo da conquista | `achievementsOptions-{N}` | N = 1, 2, 3, ... |
```

- [ ] **Step 5.2: Documentar os `data-key` de conquistas**

Após a seção dos `data-key` de níveis (`languageLevel`), adicionar:

```markdown
#### `data-key` dos tipos de conquista (`achievementsOptions`)

| Tipo (`AchievementType`) | `data-key` Gupy |
|---|---|
| `certificates` | `certificates` |
| `courses` | `courses` |
| `acknowledgements` | `acknowledgements` |
| `volunteer_work` | `volunteer_work` |
```

- [ ] **Step 5.3: Commit**

```bash
git add apps/extension/src/content/adapters/GUPY.md
git commit -m "docs: documenta achievementsOptions-N no GUPY.md"
```

---

## Task 6: Build completo e validação final

**Files:** nenhum arquivo novo — apenas validação.

- [ ] **Step 6.1: Build completo em ordem de dependência**

```bash
pnpm build:shared && pnpm build:web && pnpm build:extension
```

Esperado: todos os três builds completam sem erros TypeScript.

- [ ] **Step 6.2: Recarregar a extensão no Chrome**

1. Abrir `chrome://extensions`
2. Clicar em "Recarregar" na extensão AutoCurriculo
3. Abrir o web app (`pnpm dev:web`) e navegar para `/skills` → aba Certificados
4. Verificar que o dropdown "Tipo" aparece com as 4 opções
5. Adicionar um certificado de cada tipo e confirmar que aparece o label correto na lista

- [ ] **Step 6.3: Testar autofill na Gupy (smoke test)**

1. Abrir uma vaga em `*.gupy.io` que tenha a seção de conquistas/certificações
2. Clicar em "Autofill" na extensão
3. Verificar que o campo `achievementsOptions-1` é preenchido com a opção correta para o primeiro certificado cadastrado
4. Se nenhum campo foi preenchido (índice errado), inspecionar o `id` real do campo no DevTools:
   - Se começar em `achievementsOptions-0`, alterar `const i = idx + 1` para `const i = idx` em `gupy.ts` e rebuildar

---

## Premissas

| # | Premissa | Risco |
|---|----------|-------|
| 1 | `achievementsOptions-N` começa em índice 1 | Ajuste de 1 linha em `gupy.ts` se for índice 0 |
| 2 | Registros existentes recebem default `'certificates'` | Garantido pelo SQL `DEFAULT 'certificates'` |
| 3 | `import type { AchievementType }` não causa chunking | Seguro — type imports são apagados em compile time |
