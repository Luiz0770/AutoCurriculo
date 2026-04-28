import { supabase } from './supabaseClient';
import type {
  UserProfile,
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
  Language,
  LanguageInsert,
  LanguageUpdate,
  Certificate,
  CertificateInsert,
  CertificateUpdate,
  FullResume,
} from '@autocurriculo/shared';

// Helper para obter o user atual ou lançar erro de autenticação
async function requireUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Usuário não autenticado');
  return user.id;
}

// ============================================================
// Profile
// ============================================================

export async function getProfile(): Promise<UserProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfile(updates: UserProfileUpdate): Promise<UserProfile> {
  const userId = await requireUserId();

  // Mantém full_name sincronizado com first_name + last_name quando ambos estão presentes
  const synced: UserProfileUpdate = { ...updates };
  if (updates.first_name !== undefined || updates.last_name !== undefined) {
    const first = updates.first_name ?? '';
    const last = updates.last_name ?? '';
    const combined = `${first} ${last}`.trim();
    if (combined) synced.full_name = combined;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...synced, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// Resume Summary
// ============================================================

export async function getResumeSummary(): Promise<ResumeSummary | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('resume_summaries')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
  return data ?? null;
}

export async function upsertResumeSummary(summary: string): Promise<ResumeSummary> {
  const userId = await requireUserId();

  const { data, error } = await supabase
    .from('resume_summaries')
    .upsert(
      { user_id: userId, summary, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ============================================================
// Experiences
// ============================================================

export async function getExperiences(): Promise<Experience[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('experiences')
    .select('*')
    .eq('user_id', user.id)
    .order('start_date', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function createExperience(
  experience: Omit<ExperienceInsert, 'user_id'>
): Promise<Experience> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('experiences')
    .insert({ ...experience, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateExperience(id: string, updates: ExperienceUpdate): Promise<Experience> {
  const { data, error } = await supabase
    .from('experiences')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteExperience(id: string): Promise<void> {
  const { error } = await supabase.from('experiences').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================
// Education
// ============================================================

export async function getEducation(): Promise<Education[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('education')
    .select('*')
    .eq('user_id', user.id)
    .order('start_date', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function createEducation(
  education: Omit<EducationInsert, 'user_id'>
): Promise<Education> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('education')
    .insert({ ...education, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateEducation(id: string, updates: EducationUpdate): Promise<Education> {
  const { data, error } = await supabase
    .from('education')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteEducation(id: string): Promise<void> {
  const { error } = await supabase.from('education').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================
// Skills
// ============================================================

export async function getSkills(): Promise<Skill[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .eq('user_id', user.id)
    .order('name');

  if (error) throw error;
  return data ?? [];
}

export async function createSkill(skill: Omit<SkillInsert, 'user_id'>): Promise<Skill> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('skills')
    .insert({ ...skill, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteSkill(id: string): Promise<void> {
  const { error } = await supabase.from('skills').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================
// Languages
// ============================================================

export async function getLanguages(): Promise<Language[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('languages')
    .select('*')
    .eq('user_id', user.id)
    .order('language');

  if (error) throw error;
  return data ?? [];
}

export async function createLanguage(
  language: Omit<LanguageInsert, 'user_id'>
): Promise<Language> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('languages')
    .insert({ ...language, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateLanguage(id: string, updates: LanguageUpdate): Promise<Language> {
  const { data, error } = await supabase
    .from('languages')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteLanguage(id: string): Promise<void> {
  const { error } = await supabase.from('languages').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================
// Certificates
// ============================================================

export async function getCertificates(): Promise<Certificate[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('certificates')
    .select('*')
    .eq('user_id', user.id)
    .order('course_name');

  if (error) throw error;
  return data ?? [];
}

export async function createCertificate(
  certificate: Omit<CertificateInsert, 'user_id'>
): Promise<Certificate> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from('certificates')
    .insert({ ...certificate, user_id: userId })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCertificate(
  id: string,
  updates: CertificateUpdate
): Promise<Certificate> {
  const { data, error } = await supabase
    .from('certificates')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteCertificate(id: string): Promise<void> {
  const { error } = await supabase.from('certificates').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================
// Full Resume (composite)
// ============================================================

export async function getFullResume(): Promise<FullResume | null> {
  const profile = await getProfile();
  if (!profile) return null;

  const [summary, experiences, education, skills, languages, certificates] = await Promise.all([
    getResumeSummary(),
    getExperiences(),
    getEducation(),
    getSkills(),
    getLanguages(),
    getCertificates(),
  ]);

  return { profile, summary, experiences, education, skills, languages, certificates };
}
