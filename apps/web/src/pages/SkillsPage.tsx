import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  getLanguages,
  createLanguage,
  deleteLanguage,
  getCertificates,
  createCertificate,
  deleteCertificate,
  getSkills,
  createSkill,
  deleteSkill,
} from '../services/resumeService';
import type {
  Language,
  Certificate,
  Skill,
  LanguageLevel,
  AchievementType,
} from '@autocurriculo/shared';
import { GUPY_LANGUAGE_OPTIONS, GUPY_LANGUAGE_LABEL } from '@autocurriculo/shared';

const LANGUAGE_LEVEL_OPTIONS: { value: LanguageLevel; label: string }[] = [
  { value: 'basico', label: 'Básico' },
  { value: 'intermediario', label: 'Intermediário' },
  { value: 'avancado', label: 'Avançado' },
  { value: 'fluente', label: 'Fluente' },
];

const LANGUAGE_LEVEL_LABEL: Record<LanguageLevel, string> = Object.fromEntries(
  LANGUAGE_LEVEL_OPTIONS.map((o) => [o.value, o.label])
) as Record<LanguageLevel, string>;

const ACHIEVEMENT_TYPE_OPTIONS: { value: AchievementType; label: string }[] = [
  { value: 'certificates',     label: 'Certificado' },
  { value: 'courses',          label: 'Cursos' },
  { value: 'acknowledgements', label: 'Reconhecimento' },
  { value: 'volunteer_work',   label: 'Trabalho Voluntário' },
];

const ACHIEVEMENT_TYPE_LABEL: Record<AchievementType, string> = Object.fromEntries(
  ACHIEVEMENT_TYPE_OPTIONS.map((o) => [o.value, o.label])
) as Record<AchievementType, string>;

type Tab = 'idiomas' | 'certificados' | 'habilidades';

export default function SkillsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('idiomas');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Idiomas
  const [languages, setLanguages] = useState<Language[]>([]);
  const [langKey, setLangKey] = useState<string>('');
  const [langLevel, setLangLevel] = useState<LanguageLevel>('intermediario');

  // Certificados
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [certForm, setCertForm] = useState({
    course_name: '',
    institution: '',
    duration: '',
    description: '',
    achievement_type: 'certificates' as AchievementType,
  });

  // Habilidades
  const [skills, setSkills] = useState<Skill[]>([]);
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      await reloadAll();
      setLoading(false);
    }
    init();
  }, [navigate]);

  async function reloadAll() {
    const [langs, certs, sks] = await Promise.all([
      getLanguages(),
      getCertificates(),
      getSkills(),
    ]);
    setLanguages(langs);
    setCertificates(certs);
    setSkills(sks);
  }

  function showError(err: unknown) {
    setMessage({
      type: 'error',
      text: err instanceof Error ? err.message : 'Erro inesperado',
    });
  }

  // ===== Idiomas =====
  async function handleAddLanguage(e: React.FormEvent) {
    e.preventDefault();
    if (!langKey) return;
    if (languages.some((l) => l.language === langKey)) {
      setMessage({ type: 'error', text: 'Esse idioma já está cadastrado.' });
      return;
    }
    try {
      await createLanguage({ language: langKey, level: langLevel });
      setLangKey('');
      setLangLevel('intermediario');
      await reloadAll();
      setMessage({ type: 'success', text: 'Idioma adicionado.' });
    } catch (err) {
      showError(err);
    }
  }

  async function handleDeleteLanguage(id: string) {
    try {
      await deleteLanguage(id);
      await reloadAll();
    } catch (err) {
      showError(err);
    }
  }

  // ===== Certificados =====
  async function handleAddCertificate(e: React.FormEvent) {
    e.preventDefault();
    if (!certForm.course_name.trim() || !certForm.institution.trim()) return;
    try {
      await createCertificate({
        course_name: certForm.course_name.trim(),
        institution: certForm.institution.trim(),
        duration: certForm.duration.trim() || null,
        description: certForm.description.trim() || null,
        achievement_type: certForm.achievement_type,
      });
      setCertForm({ course_name: '', institution: '', duration: '', description: '', achievement_type: 'certificates' });
      await reloadAll();
      setMessage({ type: 'success', text: 'Certificado adicionado.' });
    } catch (err) {
      showError(err);
    }
  }

  async function handleDeleteCertificate(id: string) {
    if (!confirm('Excluir este certificado?')) return;
    try {
      await deleteCertificate(id);
      await reloadAll();
    } catch (err) {
      showError(err);
    }
  }

  // ===== Habilidades =====
  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!skillInput.trim()) return;
    try {
      await createSkill({ name: skillInput.trim(), level: null });
      setSkillInput('');
      await reloadAll();
      setMessage({ type: 'success', text: 'Habilidade adicionada.' });
    } catch (err) {
      showError(err);
    }
  }

  async function handleDeleteSkill(id: string) {
    try {
      await deleteSkill(id);
      await reloadAll();
    } catch (err) {
      showError(err);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-dark-400 text-lg">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-dark-800 bg-dark-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-dark-400 hover:text-dark-200 transition-colors flex items-center gap-2"
          >
            ← Voltar
          </button>
          <h1 className="text-lg font-semibold text-dark-100">Habilidades</h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-dark-800">
          {(
            [
              { id: 'idiomas', label: '🌐 Idiomas' },
              { id: 'certificados', label: '🎖️ Certificados' },
              { id: 'habilidades', label: '⚡ Habilidades' },
            ] as { id: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                tab === t.id
                  ? 'text-primary-400 border-primary-500'
                  : 'text-dark-400 border-transparent hover:text-dark-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {message && (
          <div
            className={`p-4 mb-6 rounded-xl text-sm ${
              message.type === 'success'
                ? 'bg-accent-500/10 border border-accent-500/30 text-accent-400'
                : 'bg-red-500/10 border border-red-500/30 text-red-400'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Idiomas */}
        {tab === 'idiomas' && (
          <section className="space-y-6">
            <form onSubmit={handleAddLanguage} className="card space-y-4">
              <h2 className="text-lg font-semibold text-dark-100">Adicionar idioma</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label htmlFor="lang_select" className="label">Idioma</label>
                  <select
                    id="lang_select"
                    value={langKey}
                    onChange={(e) => setLangKey(e.target.value)}
                    className="input-field"
                    required
                  >
                    <option value="" disabled>Selecione um idioma…</option>
                    {GUPY_LANGUAGE_OPTIONS.map((o) => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="lang_level" className="label">Nível</label>
                  <select
                    id="lang_level"
                    value={langLevel}
                    onChange={(e) => setLangLevel(e.target.value as LanguageLevel)}
                    className="input-field"
                  >
                    {LANGUAGE_LEVEL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn-primary">
                + Adicionar idioma
              </button>
            </form>

            {languages.length === 0 ? (
              <p className="text-dark-400 text-center py-8">Nenhum idioma cadastrado.</p>
            ) : (
              <ul className="space-y-2">
                {languages.map((l) => (
                  <li
                    key={l.id}
                    className="card flex items-center justify-between py-3 px-4"
                  >
                    <div>
                      <span className="text-dark-100 font-medium">
                        {GUPY_LANGUAGE_LABEL[l.language] ?? l.language}
                      </span>
                      <span className="text-dark-400 text-sm ml-3">
                        {LANGUAGE_LEVEL_LABEL[l.level]}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteLanguage(l.id)}
                      className="text-red-400 hover:text-red-300 text-sm transition-colors"
                    >
                      Excluir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Certificados */}
        {tab === 'certificados' && (
          <section className="space-y-6">
            <form onSubmit={handleAddCertificate} className="card space-y-4">
              <h2 className="text-lg font-semibold text-dark-100">Adicionar certificado</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="cert_course" className="label">Nome do curso *</label>
                  <input
                    id="cert_course"
                    type="text"
                    value={certForm.course_name}
                    onChange={(e) => setCertForm({ ...certForm, course_name: e.target.value })}
                    required
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="cert_inst" className="label">Nome da instituição *</label>
                  <input
                    id="cert_inst"
                    type="text"
                    value={certForm.institution}
                    onChange={(e) => setCertForm({ ...certForm, institution: e.target.value })}
                    required
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="cert_duration" className="label">Duração</label>
                  <input
                    id="cert_duration"
                    type="text"
                    value={certForm.duration}
                    onChange={(e) => setCertForm({ ...certForm, duration: e.target.value })}
                    placeholder="Ex: 40 horas"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="cert_type" className="label">Tipo *</label>
                  <select
                    id="cert_type"
                    value={certForm.achievement_type}
                    onChange={(e) => setCertForm({ ...certForm, achievement_type: e.target.value as AchievementType })}
                    className="input-field"
                  >
                    {ACHIEVEMENT_TYPE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="cert_desc" className="label">Descrição</label>
                  <textarea
                    id="cert_desc"
                    value={certForm.description}
                    onChange={(e) => setCertForm({ ...certForm, description: e.target.value })}
                    rows={3}
                    className="input-field resize-none"
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary">
                + Adicionar certificado
              </button>
            </form>

            {certificates.length === 0 ? (
              <p className="text-dark-400 text-center py-8">Nenhum certificado cadastrado.</p>
            ) : (
              <ul className="space-y-3">
                {certificates.map((c) => (
                  <li key={c.id} className="card">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-dark-100">{c.course_name}</h3>
                        <p className="text-dark-300">{c.institution}</p>
                        <p className="text-dark-500 text-sm mt-1">
                          {ACHIEVEMENT_TYPE_LABEL[c.achievement_type]}
                        </p>
                        {c.duration && (
                          <p className="text-dark-500 text-sm mt-1">Duração: {c.duration}</p>
                        )}
                        {c.description && (
                          <p className="text-dark-400 text-sm mt-2 whitespace-pre-line">
                            {c.description}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteCertificate(c.id)}
                        className="text-red-400 hover:text-red-300 text-sm transition-colors"
                      >
                        Excluir
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Habilidades */}
        {tab === 'habilidades' && (
          <section className="space-y-6">
            <form onSubmit={handleAddSkill} className="card space-y-4">
              <h2 className="text-lg font-semibold text-dark-100">Adicionar habilidade</h2>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Ex: TypeScript, Liderança..."
                  className="input-field flex-1"
                />
                <button type="submit" className="btn-primary whitespace-nowrap">
                  + Adicionar
                </button>
              </div>
              <p className="text-dark-500 text-xs">
                Adicione uma habilidade por vez. Aperte Enter ou clique em adicionar.
              </p>
            </form>

            {skills.length === 0 ? (
              <p className="text-dark-400 text-center py-8">Nenhuma habilidade cadastrada.</p>
            ) : (
              <div className="card">
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-500/10 border border-primary-500/30 text-primary-300 rounded-lg text-sm"
                    >
                      {s.name}
                      <button
                        onClick={() => handleDeleteSkill(s.id)}
                        className="text-primary-400 hover:text-red-400 transition-colors"
                        aria-label={`Remover ${s.name}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
