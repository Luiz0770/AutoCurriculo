# Design: Autofill de Nível de Formação no Gupy

**Data:** 2026-05-03
**Branch:** feat/forms-curriculo-usuario
**Escopo:** Extensão Chrome — adapter Gupy

---

## Contexto

O adapter Gupy (`gupy.ts`) já preenche nome do curso e instituição na aba de formação acadêmica, mas não preenche o nível de formação nem o grau (para Superior). Esses dados já existem no Supabase nas colunas `education.degree_level` e `education.degree_sub_level` — o web app já os salva via `EducationPage.tsx`. A lacuna está apenas na extensão.

---

## Campos Gupy mapeados

### `education-level-{N}` — Nível de formação

- **Padrão:** Combobox customizado (`fillGupyCombobox`)
- **Indexação:** 0-based (N = 0, 1, 2...)
- **Fonte de dados:** `education.degree_level`
- **`data-key` dos `<li>`:** idênticos aos valores do enum `DegreeLevel`

| Label Gupy | `data-key` / `DegreeLevel` |
|---|---|
| Fundamental | `lower_secondary` |
| Ensino Médio | `upper_secondary` |
| Técnico | `vocacional` |
| Superior | `tertiary` |

> Nenhum mapa de tradução necessário — os valores do enum são os próprios `data-key`.

---

### `formation-{N}` — Grau (só aparece quando `tertiary` é selecionado)

- **Padrão:** Combobox customizado (`fillGupyCombobox`)
- **Indexação:** 0-based (N = 0, 1, 2...)
- **Fonte de dados:** `education.degree_sub_level`
- **Comportamento DOM:** renderizado dinamicamente pelo React **após** `education-level-{N}` receber `tertiary`
- **`data-key` dos `<li>`:** idênticos aos valores do enum `DegreeSubLevel`

| Label Gupy | `data-key` / `DegreeSubLevel` |
|---|---|
| Tecnólogo | `technological` |
| Graduação | `graduation` |
| Pós-graduação | `post_graduate` |
| Mestrado | `master_degree` |
| Doutorado | `phd` |

---

## Abordagem escolhida

**Exportar `waitForElement` de `gupy-combobox.ts`** e usá-la em `gupy.ts` para aguardar o input `formation-{N}` aparecer no DOM antes de chamar `fillGupyCombobox`.

Alternativas descartadas:
- Novo parâmetro `waitForInput` em `fillGupyCombobox` — acrescenta responsabilidade desnecessária ao helper
- Helper local em `gupy.ts` — duplicaria a lógica de polling já existente em `waitForElement`

---

## Arquivos modificados

| Arquivo | Mudança |
|---|---|
| `apps/extension/src/content/adapters/gupy-combobox.ts` | Adicionar `export` em `waitForElement` |
| `apps/extension/src/content/adapters/gupy.ts` | Converter `forEach` de educação em `for` loop; importar `waitForElement`; adicionar duas chamadas de combobox |
| `apps/extension/src/content/adapters/GUPY.md` | Documentar `education-level-{N}` e `formation-{N}` na tabela de comboboxes (Padrão 3) |

**Sem alterações em:** tipos compartilhados, `resumeService.ts`, banco de dados Supabase.

---

## Lógica do loop de educação (após a mudança)

```typescript
// ---------- Formação acadêmica ----------
for (let idx = 0; idx < education.length; idx++) {
  const edu = education[idx];
  const i = idx + 1; // course-autocomplete e institution-autocomplete são 1-based

  const courseName = edu.field_of_study ?? edu.degree;
  if (fillById(`course-autocomplete-${i}`, courseName)) filledCount++;
  if (fillById(`institution-autocomplete-${i}`, edu.institution)) filledCount++;

  // Comboboxes de nível — 0-based
  if (edu.degree_level) {
    if (await fillGupyCombobox(`education-level-${idx}`, edu.degree_level)) filledCount++;

    // formation-{N} só existe no DOM após tertiary ser selecionado
    if (edu.degree_level === 'tertiary' && edu.degree_sub_level) {
      await waitForElement(`#formation-${idx}`);
      if (await fillGupyCombobox(`formation-${idx}`, edu.degree_sub_level)) filledCount++;
    }
  }
}
```

### Invariantes

- `degree_level === null` → comboboxes de nível são pulados sem erro
- `degree_level !== 'tertiary'` → `formation-{N}` não é tocado (não existe no DOM)
- `waitForElement` tem timeout de 2s; se não aparecer retorna `null` e `fillGupyCombobox` falha graciosamente
- Todas as chamadas de combobox são `await` em série — nunca paralelas

---

## Sem impacto em

- Web app (`EducationPage.tsx`, `resumeService.ts`) — já salva `degree_level` e `degree_sub_level`
- Supabase schema — colunas já existem com RLS correta
- Outros adapters (generic, futuras plataformas)
- Constraint de bundling do content script — `waitForElement` não tem side-effects em nível de módulo
