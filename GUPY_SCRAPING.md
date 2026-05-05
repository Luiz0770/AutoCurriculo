# AutoCurriculo — Guia de Inspeção e Mapeamento de Campos Gupy

## O que é este projeto

**AutoCurriculo** é uma extensão Chrome + web app que preenche automaticamente formulários de candidatura em portais de vagas. O usuário cadastra seu currículo uma única vez no web app e a extensão injeta os dados nos campos dos portais suportados.

O portal principal atualmente suportado é o **Gupy** (`*.gupy.io`). Os formulários da Gupy são em inputs, selects e dropdowns não respondem a atribuição direta de `.value`; é preciso disparar eventos sintéticos específicos para que o React reconheça a mudança.

---

## Como a extensão preenche os campos

Existem três padrões de preenchimento implementados em `apps/extension/src/content/adapters/gupy.ts`:

### Padrão 1 — Texto simples (`fillById`)

Campo `<input>` ou `<textarea>` localizado pelo `id`. Usa setter nativo + eventos `input`, `change`, `blur`.

```
fillById('addressZipCode', value)
```

### Padrão 2 — Label clicável (`selectLabelById`)

Campos de seleção visual (ex: gênero) que não são `<input type="radio">`, mas sim `<label>` standalone. Basta chamar `.click()` na label pelo `id`.

```
selectLabelById('gender-male')
```

### Padrão 3 — Combobox/autocomplete React (`fillGupyCombobox`)

O mais comum para campos de seleção estruturada (idioma, nível de formação, status, etc.). O input abre um dropdown dinâmico com `<li data-key="...">` quando recebe foco/click. Somente clicar no `<li>` correto salva o valor.

```
await fillGupyCombobox('education-level-0', 'tertiary')
```

**Regra obrigatória:** chamadas a `fillGupyCombobox` devem ser sempre **sequenciais** (`await` antes de cada uma). Chamadas paralelas disputam o foco do browser e corrompem o preenchimento.

---

## Como inspecionar um campo novo no portal Gupy

Ao encontrar um campo que ainda não está mapeado, siga este processo no DevTools do Chrome (F12):

### Passo 1 — Identificar o padrão

Abra o formulário de candidatura e inspecione o elemento:

- Se for `<input type="text">` ou `<textarea>` → **Padrão 1**
- Se for `<label>` sem input associado (comum em seleção de gênero) → **Padrão 2**
- Se ao clicar no input aparecer um dropdown com opções clicáveis → **Padrão 3**

### Passo 2 — Capturar o `id` do input

No painel Elements do DevTools, selecione o input e anote o atributo `id`.

Exemplos reais mapeados:

| Campo | `id` | Padrão |
|---|---|---|
| CEP | `addressZipCode` | 1 |
| Endereço | `addressStreet` | 1 |
| LinkedIn | `linkedinProfileUrl` | 1 |
| Gênero masculino | `gender-male` | 2 |
| Nível do idioma (1º) | `languageLevel-1` | 3 |
| Nível de formação (1º) | `education-level-0` | 3 |
| Grau superior (1º) | `formation-0` | 3 |
| Status de conclusão (1º) | `conclusion-status-0` | 3 |

> Campos de formação usam índice **0-based**. Campos de idioma e conquistas usam índice **1-based**. Confirme sempre ao inspecionar.

### Passo 3 — Capturar os `data-key` (somente Padrão 3)

1. Clique no input para abrir o dropdown
2. No painel Elements, localize os `<li>` que aparecem dentro do `<ul>` do dropdown
3. Anote o atributo `data-key` de cada `<li>` — **esse é o valor que o `fillGupyCombobox` precisa receber**

Exemplo de HTML do dropdown:
```html
<ul>
  <li data-key="complete">Completo</li>
  <li data-key="in_progress">Em andamento</li>
  <li data-key="incomplete">Incompleto</li>
</ul>
```

### Passo 4 — Confirmar se o campo é indexado

Se o formulário aceita múltiplos registros (ex: múltiplas formações), o `id` provavelmente tem um sufixo numérico. Adicione um segundo registro no formulário e verifique se o número no `id` muda — isso confirma o padrão de índice e a base (0 ou 1).

### Passo 5 — Verificar campos condicionais

Alguns campos só aparecem no DOM após outro ser preenchido (ex: `formation-{N}` só aparece após `education-level-{N}` ser definido como `tertiary`). Nesse caso, use `waitForElement('#formation-0')` antes de chamar `fillGupyCombobox`.

---

## Onde registrar os campos mapeados

Toda informação coletada nos passos acima deve ser registrada em:

```
apps/extension/src/content/adapters/GUPY.md
```

Esse arquivo é a fonte de verdade de todos os campos Gupy já inspecionados.

---

## Restrição de bundling (importante ao implementar)

O content script é carregado como **classic script** no Manifest V3 — não suporta módulos ES. Por isso:

- Constantes específicas da Gupy (como mapas de enum → data-key) devem ser definidas **localmente em `gupy.ts`**, nunca exportadas pelo barrel `@autocurriculo/shared`
- O `shared` tem `"sideEffects": false` para tree-shaking. Não remova isso.

---

## Referência rápida do banco de dados

Os valores que a extensão envia para os `data-key` vêm diretamente das colunas do Supabase:

| Coluna | Tipo | Exemplos de valor |
|---|---|---|
| `education.degree_level` | `DegreeLevel` | `lower_secondary`, `upper_secondary`, `vocacional`, `tertiary` |
| `education.degree_sub_level` | `DegreeSubLevel` | `graduation`, `post_graduate`, `master_degree`, `phd` |
| `education.education_status` | `EducationStatus` | `complete`, `in_progress`, `incomplete` |
| `languages.language` | `string` | `english`, `spanish`, `french` (chaves da Gupy) |
| `languages.level` | `LanguageLevel` | `basico`, `intermediario`, `avancado`, `fluente` |

Quando os `data-key` da Gupy coincidem com os valores do enum, nenhum mapa de tradução é necessário — o valor é passado diretamente. Quando diferem (ex: `LanguageLevel` usa pt-BR mas a Gupy usa inglês), um mapa local é definido em `gupy.ts`.
