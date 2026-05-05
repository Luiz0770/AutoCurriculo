# Gupy Adapter — Referência de Campos e Padrões DOM

Documento de referência para implementar e manter o autofill no portal **Gupy** (`*.gupy.io`).
Os formulários da Gupy são construídos em React — a interação com o DOM exige eventos específicos
para que o estado interno do React reconheça as mudanças.

---

## Padrão 1 — Campo de texto simples (`fillById`)

Localizado por `id`. Usa `fillField()` do shared (setter nativo + `input` + `change` + `blur`).

| Campo | `id` do input |
|---|---|
| CEP | `addressZipCode` |
| Endereço | `addressStreet` |
| URL do LinkedIn | `linkedinProfileUrl` |

---

## Padrão 2 — Seletor de gênero (`selectLabelById`)

O gênero **não** é um `<input type="radio">`. São `<label>` elementos standalone clicáveis
(sem input associado). Basta chamar `.click()` na label pelo `id`.

| Valor enum (`Gender`) | `id` da label |
|---|---|
| `feminino` | `gender-female` |
| `masculino` | `gender-male` |
| `nao_binario` | `gender-non-binary` |
| `outro` | `gender-others` |
| `prefiro_nao_informar` | `gender-no-answer` |

---

## Padrão 3 — Combobox/autocomplete customizado (`fillGupyCombobox`)

**Campos que usam este padrão:** idiomas (nome + nível), e provavelmente outros campos
de autocomplete que a Gupy adicionar no futuro (cursos, localidade, etc.).

### Como funciona no DOM

O Gupy renderiza um `<input type="text">` que, ao receber foco ou click, faz React renderizar
dinamicamente uma lista de `<li>` com atributo `data-key`. **Somente um click no `<li>` correto
salva o valor** — digitar texto no input e não clicar em nenhum item resulta em campo vazio.

```
input type="text" id="languageName-1"
  ↓ focus + click
<ul> (dropdown aparece via React state)
  <li data-key="english">Inglês</li>
  <li data-key="spanish">Espanhol</li>
  ...
</ul>
  ↓ li.click()
input.value = "Inglês"  (Gupy atualiza o campo)
```

### Sequência de eventos necessária

```
1. input.focus()          — coloca foco no input
2. input.click()          — abre o dropdown (alguns comboboxes reagem a click, não só focus)
3. waitForElement(li)     — polling (50ms × 2s) pelo <li[data-key]> aparecer no DOM
4. li.click()             — seleciona a opção
5. input.blur()           — dispara onBlur do React
6. fireOutsideClick()     — dispara pointerdown+mousedown+pointerup+mouseup+click no body
                            → força React a reconhecer "clique fora" e commitar estado
7. delay 150ms            — garante que React processa o commit antes do próximo focus
                            (sem o delay, o 2º input.focus() rouba foco antes do React commitar,
                            e o PRIMEIRO campo preenchido fica visualmente em branco)
```

`fireOutsideClick()` é necessário pois `body.click()` sozinho não simula `pointerdown`/`mousedown`,
que o React intercepta para fechar dropdowns e commitar state.

### ⚠️ Chamar SEMPRE em série (não em paralelo)

Chamadas paralelas disputam o foco do browser — o segundo `input.focus()` fecha o dropdown do
primeiro antes que o `<li>` seja clicado. **Use `await` antes de cada chamada.**

### Campos de combobox (índice 1-based)

| Campo | `id` do input | Índice |
|---|---|---|
| Nome do idioma | `languageName-{N}` | N = 1, 2, 3, ... |
| Nível do idioma | `languageLevel-{N}` | N = 1, 2, 3, ... |
| Tipo da conquista | `achievementsOptions-{N}` | N = 1, 2, 3, ... |
| Nível de formação | `education-level-{N}` | N = 0, 1, 2, ... |
| Grau (só para Superior) | `formation-{N}` | N = 0, 1, 2, ... |
| Status de conclusão | `conclusion-status-{N}` | N = 0, 1, 2, ... |

Idiomas e conquistas começam em **1**. Nível de formação e grau começam em **0**.

#### `data-key` dos idiomas (`languageName`)

As 33 chaves abaixo mapeiam diretamente para `languages.language` no banco:

```
arabic, bengali, kazakh, chinese, korean, haitian_creole, kurdish,
spanish, french, greek, hindi, hungarian, english, italian, japonese,
javanese, lahnda, malay, dutch, nepali, persian, polish, romanian,
russian, serbo_croatian, somali, swedish, thai, czech, turkish,
ukrainian, uzbekistan, vietnamese
```

> **Grafias da Gupy (sic):** `japonese` (não "japanese") e `uzbekistan` (não "uzbek").
> Português **não** está na lista — Gupy não oferece pt-BR como idioma adicionável.

#### `data-key` dos níveis (`languageLevel`)

| Enum (`LanguageLevel`) | `data-key` Gupy |
|---|---|
| `basico` | `basic` |
| `intermediario` | `intermediate` |
| `avancado` | `advanced` |
| `fluente` | `fluent` |

> `nativo` não existe na Gupy — foi removido do enum `language_level_type`.

#### `data-key` dos tipos de conquista (`achievementsOptions`)

| Tipo (`AchievementType`) | `data-key` Gupy |
|---|---|
| `certificates` | `certificates` |
| `courses` | `courses` |
| `acknowledgements` | `acknowledgements` |
| `volunteer_work` | `volunteer_work` |

#### `data-key` do nível de formação (`education-level`)

| Label Gupy | `data-key` / `DegreeLevel` |
|---|---|
| Fundamental | `lower_secondary` |
| Ensino Médio | `upper_secondary` |
| Técnico | `vocacional` |
| Superior | `tertiary` |

> Os `data-key` são idênticos aos valores do enum `DegreeLevel` — nenhum mapa de tradução necessário.
> Valores legados do enum (`ensino_fundamental`, `ensino_medio`, etc.) não têm `data-key` correspondente no Gupy — o `fillGupyCombobox` retornará `false` silenciosamente para registros com esses valores.

#### `data-key` do grau (`formation`)

Só aparece no DOM quando `education-level-{N}` = `tertiary`. O adapter aguarda com `waitForElement('#formation-{N}')` antes de chamar `fillGupyCombobox`.

| Label Gupy | `data-key` / `DegreeSubLevel` |
|---|---|
| Tecnólogo | `technological` |
| Graduação | `graduation` |
| Pós-graduação | `post_graduate` |
| Mestrado | `master_degree` |
| Doutorado | `phd` |

> Os `data-key` são idênticos aos valores do enum `DegreeSubLevel` — nenhum mapa de tradução necessário.

#### `data-key` do status de conclusão (`conclusion-status`)

| Label Gupy | `data-key` / `EducationStatus` |
|---|---|
| Completo | `complete` |
| Em andamento | `in_progress` |
| Incompleto | `incomplete` |

> Os `data-key` são idênticos aos valores do enum `EducationStatus` — nenhum mapa de tradução necessário.

---

## Padrão 4 — Experiências e formação acadêmica (`fillById` com índice)

Esses campos usam `fillById` normal, mas com índice dinâmico no `id`.

### Experiências (índice começa em **0**)

| Campo | `id` do input |
|---|---|
| Empresa | `companyName-{idx}` |
| Cargo | `role-{idx}` |
| Descrição das atividades | `activitiesPerformed-{idx}` |

### Formação acadêmica

`course-autocomplete` e `institution-autocomplete` usam índice **1-based** (N = 1, 2, ...).
`education-level` e `formation` usam índice **0-based** (N = 0, 1, ...).

| Campo | `id` do input | Índice |
|---|---|---|
| Nome do curso | `course-autocomplete-{N}` | N = 1, 2, 3, ... |
| Instituição | `institution-autocomplete-{N}` | N = 1, 2, 3, ... |
| Nível de formação | `education-level-{N}` | N = 0, 1, 2, ... |
| Grau (Superior) | `formation-{N}` | N = 0, 1, 2, ... |

### Conquistas/Certificados — campos de texto

| Campo | `id` do elemento | Índice |
|---|---|---|
| Nome do curso | `achievement-title-{idx}` | 0-based (idx) |
| Descrição | `achievementDescription-{N}` (textarea) | 1-based (N = idx + 1) |

> O combobox `achievementsOptions-{N}` e `achievementDescription-{N}` usam índice 1-based (N = idx + 1).
> `achievement-title-{idx}` usa índice 0-based (idx).
> Campos de texto são preenchidos após o combobox para não interferir no commit de estado do React.

---

## Fallback genérico

Campos não mapeados por `id` caem em `fallbackByLabelOrPlaceholder()` em `gupy.ts`,
que tenta casar por `label`/`placeholder`/`aria-label` para: `nome`, `email`,
`telefone`/`celular`, `resumo`/`objetivo`.

---

## Bundling — restrição importante

O content script é carregado como **classic script** em Manifest V3 — **não suporta
`import`** de módulos ES. Rollup/Vite não pode criar chunks separados para o content script.

**Regra:** qualquer constante ou função importada por `gupy.ts` ou `gupy-combobox.ts`
**não pode** estar em um módulo que seja re-exportado pelo barrel de `@autocurriculo/shared`
junto com código que tenha side-effects em nível de módulo (ex: `Object.fromEntries` no top-level).

O `@autocurriculo/shared` tem `"sideEffects": false` no `package.json` para habilitar
tree-shaking agressivo. Se remover isso ou adicionar código com side-effects no shared,
o Rollup voltará a criar chunks e quebrar o content script com
`"Cannot use import statement outside a module"`.

**Solução aplicada:** `GUPY_LEVEL_KEY` e `GUPY_ACHIEVEMENT_KEY` vivem direto em `gupy.ts` (não exportados pelo shared)
porque o shared exporta `GUPY_LANGUAGE_OPTIONS` e `GUPY_LANGUAGE_LABEL`, que têm
`Object.fromEntries` — ambos os exports ficam separados para evitar o problema.

---

## Adicionando novos campos Gupy

1. Inspecionar o campo no DevTools → identificar o padrão (texto simples, label, combobox)
2. Se for **combobox**: anotar o `id` do input e os `data-key` possíveis dos `<li>` neste arquivo
3. Se usar um novo set de chaves fixas (como idiomas), definir o map de enum → data-key
   localmente em `gupy.ts` (não no shared — ver seção Bundling)
4. Chamar `fillById`, `selectLabelById`, ou `fillGupyCombobox` no `gupyAdapter()` em `gupy.ts`
5. Atualizar esta documentação
