# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**AutoCurriculo** — a centralized resume system with autofill for job application portals. Users enter their resume data once in a web app, and a Chrome extension automatically fills in job application forms on supported platforms (Gupy, LinkedIn, Catho, InfoJobs). Target audience: Brazilian job seekers — UI strings, enum values, and form labels are in Portuguese (pt-BR).

## Commands

All commands use `pnpm` from the workspace root.

```bash
# Development
pnpm dev:web           # Start web app dev server
pnpm dev:extension     # Start extension dev server (watch mode)

# Build
pnpm build:shared      # MUST build shared first when types/utils change (project references)
pnpm build:web
pnpm build:extension
pnpm build:all         # Build all packages in dependency order

# Lint
pnpm lint              # Lint all packages
```

**Loading the extension in Chrome:** After `pnpm build:extension`, go to `chrome://extensions`, enable Developer Mode, click "Load unpacked", and select `apps/extension/dist/`.

The popup HTML path in `manifest.json` must match the Vite build output — currently `src/popup/index.html` in the manifest but bundled to `popup/popup.html` by Vite. Watch for this mismatch when changing the build config.

## Architecture

This is a **pnpm monorepo** with three packages:

```
packages/shared/    — shared types, Supabase client factory, autofill engine
apps/web/           — React + Vite + Tailwind web app (resume editor + auth)
apps/extension/     — Chrome Manifest v3 extension
```

### Data flow

1. User edits resume in `apps/web` → saved to Supabase across 7 tables
2. When user clicks Autofill in the extension popup → popup sends `AUTOFILL` message to content script
3. Content script asks background service worker for `GET_RESUME_DATA`
4. Background fetches all 7 resume tables in parallel (`Promise.all`) and returns a `FullResume` object
5. Content script selects a platform adapter (Gupy-specific or generic), calls `autofillForm()`
6. `autofillForm()` in `packages/shared` uses `fieldMappingDictionary` to match DOM fields by `name`, `placeholder`, `id`, `aria-label`, and `<label>` text — then fires synthetic `input`/`change`/`blur` events for React/Vue/Angular compatibility

## Database Schema (Supabase)

All tables have RLS enabled, with policies restricting `SELECT/INSERT/UPDATE/DELETE` to `auth.uid() = user_id` (or `auth.uid() = id` for `profiles`). Use the **Supabase MCP** (`mcp__supabase__apply_migration`, `mcp__supabase__list_tables`, `mcp__supabase__get_advisors`) for any schema change — do not write raw SQL files manually.

| Table | Purpose | Cardinality per user |
|-------|---------|----------------------|
| `profiles` | Personal data + address. PK = `auth.users.id` | 1 |
| `resume_summaries` | Professional summary text | 1 (`user_id` is unique) |
| `experiences` | Work history (with `salary numeric(12,2)`) | N |
| `education` | Academic history | N |
| `skills` | Free-form ability list | N |
| `languages` | Language + proficiency level | N |
| `certificates` | Course/certification records | N |

### Postgres enums (use `Database["public"]["Enums"]`)

- `gender_type`: masculino, feminino, nao_binario, outro, prefiro_nao_informar
- `marital_status_type`: solteiro, casado, divorciado, viuvo, separado, uniao_estavel
- `degree_level_type`: ensino_fundamental, ensino_medio, ensino_tecnico, graduacao, pos_graduacao, mestrado, doutorado, mba, outros
- `language_level_type`: basico, intermediario, avancado, fluente
- `skill_level`: beginner, intermediate, advanced, expert *(legacy English values — kept for compat)*

### Backward-compatibility columns

These exist for autofill compatibility and should NOT be removed:

- `profiles.full_name` — auto-synced from `first_name + last_name` by `updateProfile()` in `resumeService.ts`. The extension's autofill mapper still references `full_name` as a primary alias.
- `education.degree` — free-text legacy field. New code uses `degree_level` (enum) + `field_of_study` (course name). The form writes the human-readable label of `degree_level` into `degree` to keep both populated.

## TypeScript Types (`packages/shared/src/types/resume.types.ts`)

**Critical:** Row types are declared as `type` aliases, NOT `interface`. supabase-js v2.104+ requires `Database["public"]` to extend `GenericSchema`, which requires every `Row/Insert/Update` to be assignable to `Record<string, unknown>`. Interfaces are "open" in TS and fail this check; type aliases are "closed" and pass. **Do not convert these types back to interfaces** or all `.from('...').insert()/.update()` calls will type-fail with "argument of type ... is not assignable to parameter of type 'never'".

The `Database` type uses a `TableShape<Row, RequiredOnInsert>` helper:
- `Row`: full row type (matches DB)
- `Insert`: required keys + the rest as Partial (defaults handled by Postgres)
- `Update`: `Partial<Row>` (so `updated_at` injected by services is accepted)
- `Relationships: []` (required by `GenericTable`; we don't use generated relationships)

Schema also requires: `Views: { [_ in never]: never }`, `Functions: { [_ in never]: never }`, `Enums`, `CompositeTypes: { [_ in never]: never }`. These are needed even when empty.

When the schema changes, run `mcp__supabase__generate_typescript_types` to compare against the official Supabase-generated shape — but keep our hand-rolled types since they map to our higher-level domain types (`UserProfile`, `Experience`, etc.) used throughout the codebase.

## Web App Routes (`apps/web/src/App.tsx`)

Each Dashboard card navigates to its own route — there is no longer a single mega-form:

- `/personal-data` → `PersonalDataForm.tsx` (also handles the "Resumo Profissional" card)
- `/experiences` → `ExperiencesPage.tsx` (list + inline CRUD form)
- `/education` → `EducationPage.tsx` (list + inline CRUD form)
- `/skills` → `SkillsPage.tsx` (3 tabs: Idiomas, Certificados, Habilidades — each with its own table)
- `/resume` → redirects to `/personal-data` (legacy)

Pages follow a consistent pattern: sticky header with "← Voltar", a `<main>` with `max-w-3xl`, `card`/`input-field`/`btn-primary`/`btn-secondary`/`label` Tailwind utility classes from `index.css`. Don't introduce a separate UI library — extend the existing utility classes.

## Service Layer (`apps/web/src/services/resumeService.ts`)

- All CRUD helpers internally call `requireUserId()` (or `getUser()` returning null) so callers never pass `user_id`. The signature for create operations is `Omit<TInsert, 'user_id'>`.
- `updateProfile()` syncs `full_name` from `first_name + last_name` automatically — preserve this when adding profile updates.
- `getFullResume()` is the single composition point used by the `useResume` hook and the extension's background worker. Adding a new related table requires updating both this function AND the background service-worker query.

## Key shared exports (`packages/shared/src/index.ts`)

- **Domain types**: `UserProfile`, `Experience`, `Education`, `Skill`, `Language`, `Certificate`, `FullResume`, plus all `*Insert`/`*Update` variants
- **Enum types**: `Gender`, `MaritalStatus`, `DegreeLevel`, `LanguageLevel`, `SkillLevel`
- **`Database`** — Supabase typing root
- **`createSupabaseClient(url, key)`** — parameterized so it works in both Vite (`import.meta.env`) and the extension (env baked into the bundle)
- **`autofillForm(resume, root?)`** — main autofill entry point; returns number of fields filled
- **`fieldMappingDictionary`** — extend this to support new field types or platforms
- **`fillField(element, value)`** — uses native prototype setters to trigger React synthetic events
- **`GUPY_LANGUAGE_OPTIONS`** — 33 Gupy language keys + pt-BR labels (used by web app `SkillsPage`). Note `japonese` and `uzbekistan` are Gupy's own spellings.
- **`GUPY_LANGUAGE_LABEL`** — `Record<key, label>` derived from OPTIONS for display in the language list

> **Not exported from shared:** `GUPY_LEVEL_KEY` (level map used by the Gupy adapter) lives in `apps/extension/src/content/adapters/gupy.ts` to avoid a content-script bundling issue — see bundling constraint above.

## Extension internals (`apps/extension/src/`)

- `popup/Popup.tsx` — React UI; sends `AUTOFILL` to active tab
- `background/service-worker.ts` — handles `GET_RESUME_DATA` and `CHECK_AUTH`; owns the Supabase session. **When you add a new resume-related table, you must add a query here too** — this worker has its own hand-rolled fetch (does not import `getFullResume`).
- `content/index.ts` — injected into job portal pages; routes to platform adapters
- `content/adapters/gupy.ts` — Gupy-specific DOM adapter (async — uses combobox helper for languages)
- `content/adapters/gupy-combobox.ts` — async helper `fillGupyCombobox(inputId, dataKey)` for Gupy's React-based autocomplete fields; see `GUPY.md` in the same folder for field reference
- `content/adapters/GUPY.md` — **field reference doc**: all known Gupy field IDs, data-keys, DOM patterns, and bundling constraints
- `content/adapters/generic.ts` — fallback adapter using `autofillForm()` from shared

### Gupy adapter — three DOM patterns

1. **`fillById(id, value)`** — standard text/textarea/select; fires native setter + `input`/`change`/`blur`
2. **`selectLabelById(id)`** — standalone `<label>` click (used for gender)
3. **`fillGupyCombobox(inputId, dataKey)`** — async React autocomplete: focus → click → wait for `<li[data-key]>` → click li → `fireOutsideClick()` → 150ms delay. **Must be called sequentially (`await`), never in parallel.** See `GUPY.md` for full event rationale.

### Content script bundling constraint

Content scripts load as **classic scripts** in Manifest V3 — no ES module `import` allowed. Rollup must NOT create a separate chunk for any module imported by the content script.

- `@autocurriculo/shared` has `"sideEffects": false` in its `package.json` to enable aggressive tree-shaking. Do not remove this.
- Any module with top-level side-effects (e.g., `Object.fromEntries`) shared via the barrel will be chunked and break the content script with `"Cannot use import statement outside a module"`.
- **Rule:** constants only used by the extension (e.g., `GUPY_LEVEL_KEY`) must be defined locally in the extension, not re-exported through the shared barrel alongside side-effectful code.

## Recipes

### Adding a new resume-related table
1. `mcp__supabase__apply_migration` — create table, indexes, enable RLS, add 4 policies (`select/insert/update/delete` with `auth.uid() = user_id`)
2. Add Row/Insert/Update types in `resume.types.ts` as **type aliases** (not interfaces)
3. Add the table to the `Database["public"]["Tables"]` map using `TableShape<Row, RequiredOnInsert>`
4. Export the new types from `packages/shared/src/index.ts`
5. Add CRUD helpers in `apps/web/src/services/resumeService.ts` (omit `user_id` from create input; inject from `requireUserId()`)
6. Update `getFullResume()` AND the parallel fetch in `apps/extension/src/background/service-worker.ts` (both lists must stay in sync)
7. Add the table to the `FullResume` type
8. Add aliases to `fieldMappingDictionary` if any of its fields should be autofilled
9. `pnpm build:shared && pnpm build:web && pnpm build:extension` to validate

### Adding a new platform adapter
1. Add host permissions to `apps/extension/public/manifest.json`
2. Create `apps/extension/src/content/adapters/<platform>.ts` returning `Promise<number>` (async if it uses comboboxes)
3. Register it in `content/index.ts` `detectPlatform()` and `getAdapter()`
4. Add any new field aliases to `fieldMappingDictionary` in `packages/shared/src/utils/fieldMapper.ts`
5. Create a `<PLATFORM>.md` reference doc in the adapters folder following the `GUPY.md` pattern

### Adding a new Gupy combobox field
1. Inspect the field in DevTools — confirm the input `id` pattern and the `<li[data-key]>` values
2. Document the field in `apps/extension/src/content/adapters/GUPY.md`
3. If new enum keys needed (like `GUPY_LEVEL_KEY`), define the map locally in `gupy.ts` — do NOT add to shared barrel (bundling constraint)
4. Call `await fillGupyCombobox(inputId, dataKey)` inside the `for` loop in `gupyAdapter()` — never in a `forEach` and never in parallel

## Environment Variables

Both apps need Supabase credentials. In `apps/web`, use a `.env` file with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The extension reads credentials differently (via `chrome.storage` or hardcoded in the service worker for now — check `apps/extension/src/services/`).
