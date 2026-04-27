// ============================================================
// AutoCurriculo — Modelos de Dados (TypeScript Interfaces)
// ============================================================

/** Dados pessoais do usuário */
export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  linkedin_url?: string;
  city?: string;
  state?: string;
  country?: string;
  created_at: string;
  updated_at: string;
}

/** Resumo/objetivo profissional */
export interface ResumeSummary {
  id: string;
  user_id: string;
  summary: string;
  created_at: string;
  updated_at: string;
}

/** Experiência profissional */
export interface Experience {
  id: string;
  user_id: string;
  company: string;
  role: string;
  description?: string;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

/** Formação acadêmica */
export interface Education {
  id: string;
  user_id: string;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

/** Habilidade/competência */
export interface Skill {
  id: string;
  user_id: string;
  name: string;
  level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  created_at: string;
}

// ============================================================
// Tipos compostos para a aplicação
// ============================================================

/** Currículo completo — usado pelo Web App e pela Extensão */
export interface FullResume {
  profile: UserProfile;
  summary: ResumeSummary | null;
  experiences: Experience[];
  education: Education[];
  skills: Skill[];
}

/** Dados necessários para criar/atualizar perfil */
export type UserProfileInsert = Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>;
export type UserProfileUpdate = Partial<UserProfileInsert>;

/** Dados necessários para criar/atualizar experiência */
export type ExperienceInsert = Omit<Experience, 'id' | 'created_at' | 'updated_at'>;
export type ExperienceUpdate = Partial<ExperienceInsert>;

/** Dados necessários para criar/atualizar educação */
export type EducationInsert = Omit<Education, 'id' | 'created_at' | 'updated_at'>;
export type EducationUpdate = Partial<EducationInsert>;

/** Dados necessários para criar/atualizar skill */
export type SkillInsert = Omit<Skill, 'id' | 'created_at'>;

// ============================================================
// Tipos das tabelas Supabase (Database schema)
// ============================================================

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: UserProfile;
        Insert: UserProfileInsert & { id: string };
        Update: UserProfileUpdate;
      };
      resume_summaries: {
        Row: ResumeSummary;
        Insert: Omit<ResumeSummary, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ResumeSummary, 'id' | 'created_at' | 'updated_at'>>;
      };
      experiences: {
        Row: Experience;
        Insert: ExperienceInsert;
        Update: ExperienceUpdate;
      };
      education: {
        Row: Education;
        Insert: EducationInsert;
        Update: EducationUpdate;
      };
      skills: {
        Row: Skill;
        Insert: SkillInsert;
        Update: Partial<SkillInsert>;
      };
    };
  };
}
