# Gupy Education Level Combobox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar autofill dos comboboxes `education-level-{N}` (nível de formação) e `formation-{N}` (grau, só para Superior) no adapter Gupy, usando dados já existentes no Supabase (`education.degree_level` e `education.degree_sub_level`).

**Architecture:** Exportar `waitForElement` de `gupy-combobox.ts` para reutilização em `gupy.ts`; converter o loop síncrono de educação em `for` assíncrono; adicionar as duas chamadas de `fillGupyCombobox` com guarda condicional para `formation-{N}` (renderizado dinamicamente pelo React só após selecionar `tertiary`).

**Tech Stack:** TypeScript, Chrome Extension Manifest V3, React (Gupy DOM), Rollup/Vite (content script bundled as classic script — sem ES module imports em runtime).

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `apps/extension/src/content/adapters/gupy-combobox.ts` | Modificar | Exportar `waitForElement` |
| `apps/extension/src/content/adapters/gupy.ts` | Modificar | Importar `waitForElement`; converter forEach → for loop; adicionar comboboxes de educação |
| `apps/extension/src/content/adapters/GUPY.md` | Modificar | Documentar `education-level-{N}` e `formation-{N}` |

---

## Task 1: Exportar `waitForElement` de `gupy-combobox.ts`

**Files:**
- Modify: `apps/extension/src/content/adapters/gupy-combobox.ts:32`

- [ ] **Step 1: Adicionar `export` em `waitForElement`**

Abra `apps/extension/src/content/adapters/gupy-combobox.ts`. Localize a linha 32 (declaração de `waitForElement`). Mude de:

```typescript
function waitForElement<T extends Element>(
  selector: string,
  timeoutMs: number = DROPDOWN_TIMEOUT_MS,
): Promise<T | null> {
```

Para:

```typescript
export function waitForElement<T extends Element>(
  selector: string,
  timeoutMs: number = DROPDOWN_TIMEOUT_MS,
): Promise<T | null> {
```

Somente adicionar `export` — nenhuma outra mudança no arquivo.

- [ ] **Step 2: Verificar build da extensão**

```bash
pnpm build:extension
```

Esperado: build conclui sem erros TypeScript. O arquivo `gupy-combobox.ts` exporta `waitForElement` e `fillGupyCombobox`.

- [ ] **Step 3: Commit**

```bash
git add apps/extension/src/content/adapters/gupy-combobox.ts
git commit -m "feat: exporta waitForElement de gupy-combobox para reutilizacao"
```

---

## Task 2: Atualizar `gupy.ts` — loop de educação + novos comboboxes

**Files:**
- Modify: `apps/extension/src/content/adapters/gupy.ts`

- [ ] **Step 1: Atualizar o import de `gupy-combobox`**

Na linha 11 de `apps/extension/src/content/adapters/gupy.ts`, mude:

```typescript
import { fillGupyCombobox } from './gupy-combobox';
```

Para:

```typescript
import { fillGupyCombobox, waitForElement } from './gupy-combobox';
```

- [ ] **Step 2: Substituir o loop de educação**

Localize o bloco `// ---------- Formação acadêmica (índice começa em 1) ----------` em `gupy.ts` (linhas 98–104). Substitua o bloco inteiro:

```typescript
  // ---------- Formação acadêmica (índice começa em 1) ----------
  education.forEach((edu, idx) => {
    const i = idx + 1;
    const courseName = edu.field_of_study ?? edu.degree;
    if (fillById(`course-autocomplete-${i}`, courseName)) filledCount++;
    if (fillById(`institution-autocomplete-${i}`, edu.institution)) filledCount++;
  });
```

Por:

```typescript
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
      if (await fillGupyCombobox(`education-level-${idx}`, edu.degree_level)) filledCount++;

      // formation-{idx} só existe no DOM após tertiary ser selecionado
      if (edu.degree_level === 'tertiary' && edu.degree_sub_level) {
        await waitForElement(`#formation-${idx}`);
        if (await fillGupyCombobox(`formation-${idx}`, edu.degree_sub_level)) filledCount++;
      }
    }
  }
```

- [ ] **Step 3: Verificar build da extensão**

```bash
pnpm build:extension
```

Esperado: build sem erros. O TypeScript deve aceitar `edu.degree_level` como `string` válida para `fillGupyCombobox` (parâmetro `dataKey: string`) e `waitForElement` com seletor CSS string.

Se houver erro de tipo em `edu.degree_level`, verifique que o tipo `Education` em `resume.types.ts` declara `degree_level?: DegreeLevel | null`. O guard `if (edu.degree_level)` garante que não é `null`/`undefined` antes do uso.

- [ ] **Step 4: Commit**

```bash
git add apps/extension/src/content/adapters/gupy.ts
git commit -m "feat: autofill education-level e formation no adapter Gupy"
```

---

## Task 3: Atualizar documentação GUPY.md

**Files:**
- Modify: `apps/extension/src/content/adapters/GUPY.md`

- [ ] **Step 1: Adicionar campos novos na tabela de comboboxes**

Localize a seção `### Campos de combobox (índice 1-based)` em `GUPY.md`. A tabela atual é:

```markdown
| Campo | `id` do input | Índice |
|---|---|---|
| Nome do idioma | `languageName-{N}` | N = 1, 2, 3, ... |
| Nível do idioma | `languageLevel-{N}` | N = 1, 2, 3, ... |
| Tipo da conquista | `achievementsOptions-{N}` | N = 1, 2, 3, ... |

O índice começa em **1** (diferente de experiências que começam em 0).
```

Substitua por:

```markdown
| Campo | `id` do input | Índice |
|---|---|---|
| Nome do idioma | `languageName-{N}` | N = 1, 2, 3, ... |
| Nível do idioma | `languageLevel-{N}` | N = 1, 2, 3, ... |
| Tipo da conquista | `achievementsOptions-{N}` | N = 1, 2, 3, ... |
| Nível de formação | `education-level-{N}` | N = 0, 1, 2, ... |
| Grau (só para Superior) | `formation-{N}` | N = 0, 1, 2, ... |

Idiomas e conquistas começam em **1**. Nível de formação e grau começam em **0**.
```

- [ ] **Step 2: Adicionar tabelas de `data-key` para os novos campos**

Localize a seção `#### \`data-key\` dos tipos de conquista (\`achievementsOptions\`)` — adicione após ela:

```markdown
#### `data-key` do nível de formação (`education-level`)

| Label Gupy | `data-key` / `DegreeLevel` |
|---|---|
| Fundamental | `lower_secondary` |
| Ensino Médio | `upper_secondary` |
| Técnico | `vocacional` |
| Superior | `tertiary` |

> Os `data-key` são idênticos aos valores do enum `DegreeLevel` — nenhum mapa de tradução necessário.

#### `data-key` do grau (`formation`)

Só aparece no DOM quando `education-level-{N}` = `tertiary`. Aguardar com `waitForElement('#formation-{N}')` antes de chamar `fillGupyCombobox`.

| Label Gupy | `data-key` / `DegreeSubLevel` |
|---|---|
| Tecnólogo | `technological` |
| Graduação | `graduation` |
| Pós-graduação | `post_graduate` |
| Mestrado | `master_degree` |
| Doutorado | `phd` |

> Os `data-key` são idênticos aos valores do enum `DegreeSubLevel` — nenhum mapa de tradução necessário.
```

- [ ] **Step 3: Atualizar a seção de formação acadêmica (Padrão 4)**

Localize `### Formação acadêmica (índice começa em **1**)` e atualize para deixar claro que `course-autocomplete` e `institution-autocomplete` são 1-based, mas os novos campos são 0-based:

```markdown
### Formação acadêmica

`course-autocomplete` e `institution-autocomplete` usam índice **1-based** (N = 1, 2, ...).
`education-level` e `formation` usam índice **0-based** (N = 0, 1, ...).

| Campo | `id` do input | Índice |
|---|---|---|
| Nome do curso | `course-autocomplete-{N}` | N = 1, 2, 3, ... |
| Instituição | `institution-autocomplete-{N}` | N = 1, 2, 3, ... |
| Nível de formação | `education-level-{N}` | N = 0, 1, 2, ... |
| Grau (Superior) | `formation-{N}` | N = 0, 1, 2, ... |
```

- [ ] **Step 4: Commit**

```bash
git add apps/extension/src/content/adapters/GUPY.md
git commit -m "docs: documenta education-level-N e formation-N no GUPY.md"
```

---

## Task 4: Teste manual no Gupy

**Pré-requisito:** Tasks 1, 2 e 3 concluídas; extensão buildada.

- [ ] **Step 1: Garantir dados no Supabase**

Acesse o web app (`pnpm dev:web`) e vá em **Formação Acadêmica**. Certifique-se de ter pelo menos dois registros:
  - Um com "Superior" + algum grau (ex: Graduação)
  - Um com qualquer nível diferente de Superior (ex: Ensino Médio)

- [ ] **Step 2: Carregar a extensão buildada**

```bash
pnpm build:extension
```

Em `chrome://extensions` → Developer Mode → Load unpacked → selecione `apps/extension/dist/`.

- [ ] **Step 3: Testar no formulário Gupy**

1. Abra uma vaga no Gupy que tenha a seção de formação acadêmica
2. Adicione manualmente as seções de formação até o número que você tem no currículo
3. Clique no botão Autofill da extensão
4. Verifique:
   - O combobox `education-level-{N}` de cada formação foi preenchido
   - Para a formação "Superior": o combobox `formation-{N}` foi preenchido com o grau correto após o React renderizá-lo
   - Para formações não-Superior: o campo `formation-{N}` não foi tocado (não existe no DOM)
   - Os campos `course-autocomplete` e `institution-autocomplete` continuam funcionando normalmente

- [ ] **Step 4: Verificar contagem de campos preenchidos**

O console da extensão (background service worker em `chrome://extensions` → Inspect views) deve mostrar a contagem de campos preenchidos aumentada em relação ao antes (2 novos campos por formação Superior, 1 por não-Superior).
