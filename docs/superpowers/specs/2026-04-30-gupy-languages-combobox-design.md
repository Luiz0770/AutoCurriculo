# Design: Gupy Languages Combobox Autofill

**Date:** 2026-04-30
**Scope:** Idiomas — UI no web app, schema do banco, e autofill na Gupy via combobox.

## Problema

O autofill atual da Gupy não preenche os campos de idioma. O motivo é estrutural:

- A coluna `languages.language` é texto livre (ex: `"Inglês"`), enquanto a Gupy precisa do `data-key` (`"english"`).
- O `<input id="languageName-N">` da Gupy é um combobox React: digitar texto no input **não salva nada**. É obrigatório clicar em um `<li[data-key]>` que renderiza dentro do dropdown depois que o input recebe foco.
- O `<input id="languageLevel-N">` segue o mesmo padrão, com `data-key` em `basic`/`intermediate`/`advanced`/`fluent` (sem `native`).

## Decisões de design

| # | Decisão | Justificativa |
|---|---------|---------------|
| 1 | **Armazenar a key Gupy direto na coluna `languages.language`** | Alinha o banco com o domínio do autofill; UI traduz com map estático. |
| 2 | **Limpar `languages` na migração** | Único usuário em dev; nenhum dado de produção a preservar. |
| 3 | **Remover `nativo` do enum `language_level_type`** | Gupy não tem `native`. YAGNI: futuros portais que tiverem podem reabrir essa decisão. |
| 4 | **Helper combobox isolado em `gupy-combobox.ts`** | Outros campos da Gupy usam o mesmo padrão (autocompletes), mas só Gupy — não vai para `packages/shared`. |
| 5 | **`gupyAdapter` vira `async`** | `fillGupyCombobox` é assíncrono (espera o dropdown renderizar). |
| 6 | **Idiomas preenchidos sequencialmente** | Dois dropdowns simultâneos disputariam o foco. |
| 7 | **Validação dupla:** dropdown fechou + `input.value` não-vazio | Evita falso positivo de "clicou mas a Gupy rejeitou". |

## Idiomas suportados (33)

Lista exata da Gupy. Cada `key` bate com o atributo `data-key` do `<li>` no DOM:

```
arabic, bengali, kazakh, chinese, korean, haitian_creole, kurdish,
spanish, french, greek, hindi, hungarian, english, italian, japonese,
javanese, lahnda, malay, dutch, nepali, persian, polish, romanian,
russian, serbo_croatian, somali, swedish, thai, czech, turkish,
ukrainian, uzbekistan, vietnamese
```

`japonese` e `uzbekistan` são as grafias literais da Gupy (sic). Português **não** está na lista — Gupy não oferece pt-BR como idioma adicionável.

## Mapeamento de níveis

| Enum (`LanguageLevel`) | Gupy `data-key` |
|---|---|
| `basico` | `basic` |
| `intermediario` | `intermediate` |
| `avancado` | `advanced` |
| `fluente` | `fluent` |

## Arquivos afetados

```
NOVO: packages/shared/src/constants/languages.ts
        - GUPY_LANGUAGE_OPTIONS: ReadonlyArray<{key, label}>
        - GUPY_LANGUAGE_LABEL: Record<key, label>
        - GUPY_LEVEL_KEY: Record<LanguageLevel, gupyKey>

MOD:  packages/shared/src/types/resume.types.ts
        - LanguageLevel: remove 'nativo'

MOD:  packages/shared/src/index.ts
        - export das novas constantes

MOD:  apps/web/src/pages/SkillsPage.tsx
        - Aba Idiomas: <input> -> <select> populado de GUPY_LANGUAGE_OPTIONS
        - Estado langInput -> langKey
        - Bloqueia duplicatas
        - Renderiza label via GUPY_LANGUAGE_LABEL
        - LANGUAGE_LEVEL_OPTIONS sem 'nativo'

NOVO: apps/extension/src/content/adapters/gupy-combobox.ts
        - waitForElement<T>(selector, timeoutMs): Promise<T | null>
        - fillGupyCombobox(inputId, dataKey): Promise<boolean>

MOD:  apps/extension/src/content/adapters/gupy.ts
        - gupyAdapter agora é async, retorna Promise<number>
        - Loop async sobre resume.languages, chama fillGupyCombobox para name e level
        - Index 1-based (languageName-1, languageLevel-1, ...)

MOD:  apps/extension/src/content/index.ts
        - await gupyAdapter(resume) no call-site

MIGR: nova migração via mcp__supabase__apply_migration
        - DELETE FROM languages
        - ALTER TYPE language_level_type RENAME TO language_level_type_old
        - CREATE TYPE language_level_type AS ENUM (basico, intermediario, avancado, fluente)
        - ALTER TABLE languages ALTER COLUMN level TYPE language_level_type USING level::text::language_level_type
        - DROP TYPE language_level_type_old
```

## Helper combobox — comportamento

```ts
async function fillGupyCombobox(inputId: string, dataKey: string): Promise<boolean>
```

Fluxo:
1. Localiza `<input id={inputId}>`. Se não for `HTMLInputElement`, retorna `false`.
2. `input.focus()` + `input.click()` — abre o dropdown (cobre comboboxes que reagem a focus ou a click).
3. Polling (intervalo 50ms, timeout 2000ms) por `li[data-key="{escaped}"]`. Se não aparecer, faz `input.blur()` e retorna `false`.
4. `li.click()` — seleciona a opção.
5. **Validação:** o `<li>` desapareceu do DOM **e** `input.value.trim()` não é vazio.
6. `input.blur()` (dispara onBlur do React).
7. Retorna `true` se ambas as condições da validação passaram.

`CSS.escape(dataKey)` é usado para blindar contra caracteres especiais futuros.

## Critérios de sucesso

- Build (`pnpm build:shared && build:web && build:extension`) passa sem erros de tipo.
- `SELECT enum_range(NULL::language_level_type)` retorna `{basico,intermediario,avancado,fluente}`.
- Aba Idiomas no web app lista os 33 idiomas em ordem alfabética pt-BR; cadastros gravam a key Gupy na coluna `language`.
- Em uma vaga real da Gupy com 2 inputs de idioma criados manualmente, clicar Autofill preenche ambos `languageName-1`/`languageName-2` **e** seus respectivos `languageLevel-N`. O input fica com o label da Gupy populado, não vazio.
- Cadastros que não tenham `<li>` correspondente (key inválida, dropdown não carregou) falham silenciosamente sem quebrar a página.

## Fora de escopo

- Outros portais (LinkedIn, Catho, InfoJobs).
- Reuso do helper combobox para outros campos Gupy fora de idiomas (será feito sob demanda; o helper já está pronto).
- Suportar idiomas que a Gupy não tem (incluindo português).
- Reintroduzir `nativo` no enum.
- Tornar `language` um enum Postgres estrito.

## Riscos

- **Timeout de 2000ms é arbitrário.** Conexão ruim pode causar falso negativo. Ajustável depois.
- **Index 1-based assumido.** Se a Gupy começar em 0 na prática, é uma linha pra ajustar (`const i = idx;`).
- **`gupyAdapter` async** muda o contrato. O caller em `content/index.ts` precisa `await`. Verificar se já está em contexto async (esperado: sim, pois é callback de `chrome.runtime.onMessage`).
