// ============================================================
// AutoCurriculo — Modelos de Dados (TypeScript Interfaces)
// ============================================================

// Enums (espelham os tipos PostgreSQL)
export type Gender =
  | 'masculino'
  | 'feminino'
  | 'nao_binario'
  | 'outro'
  | 'prefiro_nao_informar';

export type MaritalStatus =
  | 'solteiro'
  | 'casado'
  | 'divorciado'
  | 'viuvo'
  | 'separado'
  | 'uniao_estavel';

export type DegreeLevel =
  // valores novos
  | 'lower_secondary'
  | 'upper_secondary'
  | 'vocacional'
  | 'tertiary'
  // legado — mantidos para compatibilidade com dados existentes no banco
  | 'ensino_fundamental'
  | 'ensino_medio'
  | 'ensino_tecnico'
  | 'graduacao'
  | 'pos_graduacao'
  | 'mestrado'
  | 'doutorado'
  | 'mba'
  | 'outros';

export type DegreeSubLevel =
  | 'technological'
  | 'graduation'
  | 'post_graduate'
  | 'master_degree'
  | 'phd';

export type EducationStatus = 'complete' | 'in_progress' | 'incomplete';

export type LanguageLevel =
  | 'basico'
  | 'intermediario'
  | 'avancado'
  | 'fluente';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type AchievementType =
  | 'certificates'
  | 'courses'
  | 'acknowledgements'
  | 'volunteer_work';

/** Dados pessoais do usuário */
export type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  first_name?: string | null;
  last_name?: string | null;
  birth_date?: string | null;
  cpf?: string | null;
  gender?: Gender | null;
  phone?: string | null;
  marital_status?: MaritalStatus | null;
  // Endereço
  cep?: string | null;
  street?: string | null;
  address_number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  // Outros
  linkedin_url?: string | null;
  created_at: string;
  updated_at: string;
}

/** Resumo/objetivo profissional */
export type ResumeSummary = {
  id: string;
  user_id: string;
  summary: string;
  created_at: string;
  updated_at: string;
}

/** Experiência profissional */
export type Experience = {
  id: string;
  user_id: string;
  company: string;
  role: string;
  description?: string | null;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  salary?: number | null;
  created_at: string;
  updated_at: string;
}

/** Formação acadêmica */
export type Education = {
  id: string;
  user_id: string;
  institution: string;
  degree: string;
  degree_level?: DegreeLevel | null;
  degree_sub_level?: DegreeSubLevel | null;
  education_status?: EducationStatus | null;
  field_of_study?: string | null;
  start_date: string;
  end_date?: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

/** Habilidade/competência (lista de habilidades) */
export type Skill = {
  id: string;
  user_id: string;
  name: string;
  level?: SkillLevel | null;
  created_at: string;
}

/** Idioma */
export type Language = {
  id: string;
  user_id: string;
  language: string;
  level: LanguageLevel;
  created_at: string;
  updated_at: string;
}

/** Certificado/curso complementar */
export type Certificate = {
  id: string;
  user_id: string;
  course_name: string;
  institution: string;
  duration?: string | null;
  description?: string | null;
  achievement_type: AchievementType;
  created_at: string;
  updated_at: string;
}

// ============================================================
// Tipos compostos para a aplicação
// ============================================================

/** Currículo completo — usado pelo Web App e pela Extensão */
export type FullResume = {
  profile: UserProfile;
  summary: ResumeSummary | null;
  experiences: Experience[];
  education: Education[];
  skills: Skill[];
  languages: Language[];
  certificates: Certificate[];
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
export type SkillUpdate = Partial<SkillInsert>;

/** Dados necessários para criar/atualizar idioma */
export type LanguageInsert = Omit<Language, 'id' | 'created_at' | 'updated_at'>;
export type LanguageUpdate = Partial<LanguageInsert>;

/** Dados necessários para criar/atualizar certificado */
export type CertificateInsert = Omit<Certificate, 'id' | 'created_at' | 'updated_at'>;
export type CertificateUpdate = Partial<CertificateInsert>;

// ============================================================
// Tipos das tabelas Supabase (Database schema)
// ============================================================

// Helper para construir tipos de tabela compatíveis com supabase-js,
// onde campos com defaults (id, created_at, updated_at) são opcionais no Insert
// e Update é Partial<Row>.
type TableShape<Row, RequiredOnInsert extends keyof Row = never> = {
  Row: Row;
  Insert: Pick<Row, Extract<RequiredOnInsert, keyof Row>> &
    Partial<Omit<Row, Extract<RequiredOnInsert, keyof Row>>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: TableShape<UserProfile, 'id' | 'email'>;
      resume_summaries: TableShape<ResumeSummary, 'user_id'>;
      experiences: TableShape<Experience, 'user_id' | 'company' | 'role' | 'start_date'>;
      education: TableShape<Education, 'user_id' | 'institution' | 'degree' | 'start_date'>;
      skills: TableShape<Skill, 'user_id' | 'name'>;
      languages: TableShape<Language, 'user_id' | 'language' | 'level'>;
      certificates: TableShape<Certificate, 'user_id' | 'course_name' | 'institution'>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      gender_type: Gender;
      marital_status_type: MaritalStatus;
      degree_level_type: DegreeLevel;
      degree_sub_level_type: DegreeSubLevel;
      education_status_type: EducationStatus;
      language_level_type: LanguageLevel;
      skill_level: SkillLevel;
      achievement_type: AchievementType;
    };
    CompositeTypes: { [_ in never]: never };
  };
}
