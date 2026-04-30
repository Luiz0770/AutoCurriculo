# Design: Gupy Gender Label Selector

**Date:** 2026-04-29
**Scope:** `apps/extension/src/content/adapters/gupy.ts`

## Problem

The current `selectRadioById` function looks for an `HTMLInputElement[type="radio"]` by ID to select the user's gender on Gupy forms. However, the actual Gupy DOM uses standalone `<label>` elements (not associated with any input) as the clickable gender selectors. The function always returns `false` and gender is never filled.

## Solution

Replace `selectRadioById` with `selectLabelById`, a function that finds a `<label>` element by ID and calls `.click()` on it.

## IDs (already correct in `genderIdMap`)

| Gender enum value      | Label ID              |
|------------------------|-----------------------|
| `feminino`             | `gender-female`       |
| `masculino`            | `gender-male`         |
| `nao_binario`          | `gender-non-binary`   |
| `outro`                | `gender-others`       |
| `prefiro_nao_informar` | `gender-no-answer`    |

## Changes

### `apps/extension/src/content/adapters/gupy.ts`

**Remove** `selectRadioById` (currently lines 51–57).

**Add** `selectLabelById`:

```ts
function selectLabelById(id: string): boolean {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLLabelElement)) return false;
  el.click();
  return true;
}
```

**Update call-site** in `gupyAdapter` — replace `selectRadioById` with `selectLabelById`:

```ts
if (profile.gender && genderIdMap[profile.gender]) {
  if (selectLabelById(genderIdMap[profile.gender])) filledCount++;
}
```

## Out of scope

- `genderIdMap` — no changes needed, IDs are already correct
- `fieldMapper.ts` — no changes
- Any other adapter or shared package file

## Success criteria

- Calling `gupyAdapter` with a resume that has `profile.gender = 'feminino'` clicks the element with `id="gender-female"`
- `filledCount` increments by 1 when the label is found and clicked
- No regression in the other fields filled by `gupyAdapter`
