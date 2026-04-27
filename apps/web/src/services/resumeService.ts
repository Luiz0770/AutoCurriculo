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
  FullResume,
} from '@autocurriculo/shared';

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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Usuário não autenticado');

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', user.id)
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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Usuário não autenticado');

  const { data, error } = await supabase
    .from('resume_summaries')
    .upsert(
      { user_id: user.id, summary, updated_at: new Date().toISOString() },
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

export async function createExperience(experience: ExperienceInsert): Promise<Experience> {
  const { data, error } = await supabase
    .from('experiences')
    .insert(experience)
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

export async function createEducation(education: EducationInsert): Promise<Education> {
  const { data, error } = await supabase
    .from('education')
    .insert(education)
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

export async function createSkill(skill: SkillInsert): Promise<Skill> {
  const { data, error } = await supabase
    .from('skills')
    .insert(skill)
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
// Full Resume (composite)
// ============================================================

export async function getFullResume(): Promise<FullResume | null> {
  const profile = await getProfile();
  if (!profile) return null;

  const [summary, experiences, education, skills] = await Promise.all([
    getResumeSummary(),
    getExperiences(),
    getEducation(),
    getSkills(),
  ]);

  return { profile, summary, experiences, education, skills };
}
