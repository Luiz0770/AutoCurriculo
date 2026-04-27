// ============================================================
// @autocurriculo/shared — Barrel exports
// ============================================================

// Types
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
  FullResume,
  Database,
} from './types/resume.types';

// Supabase client
export { createSupabaseClient } from './supabase/client';
export type { SupabaseClient } from './supabase/client';

// Field mapper & autofill engine
export {
  fieldMappingDictionary,
  normalizeText,
  detectFormFields,
  getValueFromResume,
  fillField,
  autofillForm,
} from './utils/fieldMapper';
export type { FieldMatch } from './utils/fieldMapper';
