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
  SkillUpdate,
  Language,
  LanguageInsert,
  LanguageUpdate,
  Certificate,
  CertificateInsert,
  CertificateUpdate,
  FullResume,
  Database,
  Gender,
  MaritalStatus,
  DegreeLevel,
  DegreeSubLevel,
  EducationStatus,
  LanguageLevel,
  SkillLevel,
  AchievementType,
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

// Language constants
export {
  GUPY_LANGUAGE_OPTIONS,
  GUPY_LANGUAGE_LABEL,
} from './constants/languages';
