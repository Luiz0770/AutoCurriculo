# Design: Campo `achievement_type` em Certificados + Autofill Gupy

**Data:** 2026-05-03
**Branch:** feat/forms-curriculo-usuario
**Status:** Aprovado

---

## Objetivo

Adicionar um campo de tipo/categoria (`achievement_type`) à tabela `certificates` do Supabase,
expor um dropdown de seleção na aba "Certificados" do web app, e configurar o autofill da extensão
para preencher o combobox `achievementsOptions-N` no portal Gupy com o tipo de cada conquista.

---

## Opções de tipo

| Label (pt-BR)       | Valor enum / data-key Gupy |
|---------------------|----------------------------|
| Certificado         | `certificates`             |
| Cursos              | `courses`                  |
| Reconhecimento      | `acknowledgements`         |
| Trabalho Voluntário | `volunteer_work`           |

O valor padrão é `certificates` (obrigatório — sem opção "não especificado").

---

## 1. Banco de dados (Supabase)

**Migration única via `mcp__supabase__apply_migration`:**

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

- Registros existentes recebem default `'certificates'` automaticamente.
- Nenhuma política RLS precisa ser alterada.

---

## 2. Tipos TypeScript (`packages/shared/src/types/resume.types.ts`)

### 2.1 Novo type alias

```ts
export type AchievementType =
  | 'certificates'
  | 'courses'
  | 'acknowledgements'
  | 'volunteer_work';
```

Declarado junto aos outros enums no topo do arquivo (`Gender`, `MaritalStatus`, etc.).

### 2.2 Tipo `Certificate` atualizado

```ts
export type Certificate = {
  id: string;
  user_id: string;
  course_name: string;
  institution: string;
  duration?: string | null;
  description?: string | null;
  achievement_type: AchievementType;  // ← novo campo
  created_at: string;
  updated_at: string;
}
```

### 2.3 Database schema

`CertificateInsert` e `CertificateUpdate` herdam automaticamente via `TableShape` —
nenhuma mudança extra necessária neles.

Adicionar ao mapa `Enums` em `Database`:

```ts
Enums: {
  // ...existentes...
  achievement_type: AchievementType;
};
```

### 2.4 Barrel export

Adicionar `AchievementType` ao `packages/shared/src/index.ts`.

---

## 3. Web App — `apps/web/src/pages/SkillsPage.tsx`

### 3.1 Constante de opções (acima do componente)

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

### 3.2 Estado do formulário

```ts
const [certForm, setCertForm] = useState({
  course_name: '',
  institution: '',
  duration: '',
  description: '',
  achievement_type: 'certificates' as AchievementType,
});
```

### 3.3 Formulário — novo `<select>`

Adicionado à grade existente (ao lado de `cert_duration`), com label "Tipo *":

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

### 3.4 Chamada `createCertificate`

```ts
await createCertificate({
  course_name: certForm.course_name.trim(),
  institution: certForm.institution.trim(),
  duration: certForm.duration.trim() || null,
  description: certForm.description.trim() || null,
  achievement_type: certForm.achievement_type,  // ← novo
});
```

### 3.5 Reset do formulário

```ts
setCertForm({ course_name: '', institution: '', duration: '', description: '', achievement_type: 'certificates' });
```

### 3.6 Lista de certificados

Exibir o label do tipo como texto secundário (abaixo do `institution`):

```tsx
<p className="text-dark-500 text-sm mt-1">
  {ACHIEVEMENT_TYPE_LABEL[c.achievement_type]}
</p>
```

---

## 4. Extensão Chrome — Autofill Gupy

### 4.1 Arquivo `apps/extension/src/content/adapters/gupy.ts`

**Mapa local** (não vai para o shared — restrição de bundling do content script):

```ts
import type { AchievementType } from '@autocurriculo/shared';

const GUPY_ACHIEVEMENT_KEY: Record<AchievementType, string> = {
  certificates:     'certificates',
  courses:          'courses',
  acknowledgements: 'acknowledgements',
  volunteer_work:   'volunteer_work',
};
```

**Desestruturação** — adicionar `certificates` ao destructuring de `resume`:

```ts
const { profile, experiences, education, languages, certificates } = resume;
```

**Loop sequencial** após o bloco de idiomas:

```ts
// ---------- Conquistas (combobox — sequencial, índice começa em 1) ----------
for (let idx = 0; idx < certificates.length; idx++) {
  const cert = certificates[idx];
  const i = idx + 1;
  if (await fillGupyCombobox(`achievementsOptions-${i}`, GUPY_ACHIEVEMENT_KEY[cert.achievement_type])) {
    filledCount++;
  }
}
```

> **Premissa de índice:** começa em **1**, seguindo o padrão de idiomas e formação.
> Se testes mostrarem índice 0, ajustar `const i = idx + 1` para `const i = idx`.

### 4.2 Arquivo `apps/extension/src/content/adapters/GUPY.md`

Adicionar à tabela do Padrão 3 (combobox):

| Campo            | `id` do input           | Índice     |
|------------------|-------------------------|------------|
| Tipo da conquista | `achievementsOptions-{N}` | N = 1, 2, 3, ... |

Adicionar os `data-key` documentados:

```
certificates, courses, acknowledgements, volunteer_work
```

---

## 5. Ordem de build

```bash
pnpm build:shared        # tipos novos
pnpm build:web           # web app com dropdown
pnpm build:extension     # adapter atualizado
```

---

## Premissas e riscos

| # | Premissa | Risco se errada |
|---|----------|-----------------|
| 1 | `achievementsOptions-N` começa em índice 1 | Nenhum campo preenchido; ajuste de 1 linha em `gupy.ts` |
| 2 | Registros existentes na tabela `certificates` são compatíveis com default `'certificates'` | Nenhum — o SQL garante o default |
| 3 | `AchievementType` não tem side-effects no nível de módulo | Seguro — é um `type alias` puro, sem código executável |
