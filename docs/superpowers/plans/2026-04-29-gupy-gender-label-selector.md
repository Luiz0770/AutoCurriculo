# Gupy Gender Label Selector — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir o seletor de gênero no adapter Gupy para clicar em `<label>` standalone em vez de procurar por `<input type="radio">`.

**Architecture:** Substituição direta de uma função helper (`selectRadioById` → `selectLabelById`) em `gupy.ts`. O `genderIdMap` já está correto e não muda. Nenhum outro arquivo é tocado.

**Tech Stack:** TypeScript, Chrome Extension Manifest v3, DOM API

---

### Task 1: Atualizar o adapter Gupy

**Files:**
- Modify: `apps/extension/src/content/adapters/gupy.ts:51-57` (função helper) e linha 74 (call-site)

- [ ] **Step 1: Remover `selectRadioById` e adicionar `selectLabelById`**

Substituir o bloco atual (linhas 51–57):

```ts
// REMOVER este bloco:
function selectRadioById(id: string): boolean {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio') return false;
  if (!el.checked) el.click();
  return true;
}
```

Pelo novo:

```ts
// ADICIONAR no lugar:
/** Clica em uma label localizada por id. Retorna true se encontrou e clicou. */
function selectLabelById(id: string): boolean {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLLabelElement)) return false;
  el.click();
  return true;
}
```

- [ ] **Step 2: Atualizar o call-site no `gupyAdapter`**

Localizar (aproximadamente linha 74):

```ts
if (selectRadioById(genderIdMap[profile.gender])) filledCount++;
```

Substituir por:

```ts
if (selectLabelById(genderIdMap[profile.gender])) filledCount++;
```

- [ ] **Step 3: Build para validar TypeScript**

```bash
pnpm build:extension
```

Esperado: build sem erros de tipo. Se aparecer erro de `selectRadioById` não encontrado, confirmar que o call-site foi atualizado no Step 2.

- [ ] **Step 4: Verificação manual no browser**

1. Abrir `chrome://extensions` → habilitar Developer Mode → "Load unpacked" apontando para `apps/extension/dist/`
2. Acessar qualquer vaga em `*.gupy.io`
3. Abrir DevTools → Console e executar:

```js
document.getElementById('gender-female')  // deve retornar <label id="gender-female">
document.getElementById('gender-male')    // deve retornar <label id="gender-male">
```

4. Clicar em "Autofill" na extensão com um perfil que tenha `gender = 'feminino'`
5. Esperado: label `gender-female` fica visualmente selecionada (estado ativo do componente Gupy)

- [ ] **Step 5: Commit**

```bash
git add apps/extension/src/content/adapters/gupy.ts
git commit -m "fix: corrige seletor de genero no adapter Gupy para usar label em vez de radio input"
```
