import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  getEducation,
  createEducation,
  updateEducation,
  deleteEducation,
} from '../services/resumeService';
import type { Education, DegreeLevel, DegreeSubLevel, EducationStatus } from '@autocurriculo/shared';

const DEGREE_LEVEL_OPTIONS: { value: DegreeLevel; label: string }[] = [
  { value: 'lower_secondary', label: 'Fundamental' },
  { value: 'upper_secondary', label: 'Ensino Médio' },
  { value: 'vocacional',      label: 'Técnico' },
  { value: 'tertiary',        label: 'Superior' },
];

const DEGREE_SUB_LEVEL_OPTIONS: { value: DegreeSubLevel; label: string }[] = [
  { value: 'technological', label: 'Tecnólogo' },
  { value: 'graduation',    label: 'Graduação' },
  { value: 'post_graduate', label: 'Pós-graduação' },
  { value: 'master_degree', label: 'Mestrado' },
  { value: 'phd',           label: 'Doutorado' },
];

const EDUCATION_STATUS_OPTIONS: { value: EducationStatus; label: string }[] = [
  { value: 'complete',    label: 'Completo' },
  { value: 'in_progress', label: 'Em andamento' },
  { value: 'incomplete',  label: 'Incompleto' },
];

const DEGREE_LEVEL_LABEL: Partial<Record<DegreeLevel, string>> = Object.fromEntries(
  DEGREE_LEVEL_OPTIONS.map((o) => [o.value, o.label])
);

const DEGREE_SUB_LEVEL_LABEL: Record<DegreeSubLevel, string> = Object.fromEntries(
  DEGREE_SUB_LEVEL_OPTIONS.map((o) => [o.value, o.label])
) as Record<DegreeSubLevel, string>;

const EDUCATION_STATUS_LABEL: Record<EducationStatus, string> = Object.fromEntries(
  EDUCATION_STATUS_OPTIONS.map((o) => [o.value, o.label])
) as Record<EducationStatus, string>;

interface FormState {
  id?: string;
  degree_level: DegreeLevel | '';
  degree_sub_level: DegreeSubLevel | '';
  education_status: EducationStatus | '';
  field_of_study: string;
  institution: string;
  start_date: string;
  end_date: string;
}

const EMPTY_FORM: FormState = {
  degree_level: '',
  degree_sub_level: '',
  education_status: '',
  field_of_study: '',
  institution: '',
  start_date: '',
  end_date: '',
};

function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  const [year, month] = value.split('-');
  return `${month}/${year}`;
}

function degreeLabelFor(item: Education): string {
  if (item.degree_sub_level) {
    return DEGREE_SUB_LEVEL_LABEL[item.degree_sub_level] ?? item.degree_sub_level;
  }
  if (item.degree_level) {
    return DEGREE_LEVEL_LABEL[item.degree_level] ?? item.degree_level;
  }
  return item.degree;
}

export default function EducationPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<Education[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      await reload();
      setLoading(false);
    }
    init();
  }, [navigate]);

  async function reload() {
    const data = await getEducation();
    setItems(data);
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(item: Education) {
    setForm({
      id: item.id,
      degree_level: (item.degree_level as DegreeLevel) ?? '',
      degree_sub_level: (item.degree_sub_level as DegreeSubLevel) ?? '',
      education_status: (item.education_status as EducationStatus) ?? '',
      field_of_study: item.field_of_study ?? '',
      institution: item.institution,
      start_date: item.start_date,
      end_date: item.end_date ?? '',
    });
    setShowForm(true);
  }

  function closeForm() {
    setForm(EMPTY_FORM);
    setShowForm(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const isInProgress = form.education_status === 'in_progress';
      const effectiveIsCurrent = isInProgress;

      // `degree` (legacy NOT NULL) recebe o label mais específico disponível
      let degreeLabel = '';
      if (form.degree_level === 'tertiary' && form.degree_sub_level) {
        degreeLabel = DEGREE_SUB_LEVEL_LABEL[form.degree_sub_level as DegreeSubLevel] ?? '';
      } else if (form.degree_level) {
        degreeLabel = DEGREE_LEVEL_LABEL[form.degree_level as DegreeLevel] ?? '';
      }

      const payload = {
        degree: degreeLabel,
        degree_level: form.degree_level || null,
        degree_sub_level: form.degree_level === 'tertiary'
          ? (form.degree_sub_level as DegreeSubLevel || null)
          : null,
        education_status: form.education_status as EducationStatus || null,
        field_of_study: form.field_of_study || null,
        institution: form.institution,
        start_date: form.start_date,
        end_date: effectiveIsCurrent ? null : (form.end_date || null),
        is_current: effectiveIsCurrent,
      };

      if (form.id) {
        await updateEducation(form.id, payload);
      } else {
        await createEducation(payload);
      }

      await reload();
      closeForm();
      setMessage({ type: 'success', text: 'Formação salva com sucesso!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar formação',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esta formação?')) return;
    try {
      await deleteEducation(id);
      await reload();
      setMessage({ type: 'success', text: 'Formação removida.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao excluir',
      });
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
          <h1 className="text-lg font-semibold text-dark-100">Formação Acadêmica</h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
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

        {!showForm && (
          <>
            <div className="flex justify-between items-center mb-6">
              <p className="text-dark-400 text-sm">
                {items.length} formação(ões) cadastrada(s)
              </p>
              <button onClick={openCreate} className="btn-primary py-2 px-4 text-sm">
                + Adicionar
              </button>
            </div>

            {items.length === 0 ? (
              <div className="card text-center py-12">
                <p className="text-dark-400">Nenhuma formação cadastrada.</p>
                <button onClick={openCreate} className="btn-primary mt-4">
                  Adicionar primeira formação
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {items.map((item) => (
                  <li key={item.id} className="card">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-dark-100">
                          {item.field_of_study || item.degree}
                        </h3>
                        <p className="text-dark-300">{item.institution}</p>
                        <p className="text-dark-400 text-sm mt-1">{degreeLabelFor(item)}</p>
                        <p className="text-dark-500 text-sm mt-1">
                          {formatDate(item.start_date)} —{' '}
                          {item.is_current ? 'Em andamento' : formatDate(item.end_date)}
                          {item.education_status && (
                            <span className="ml-2 text-dark-500">
                              · {EDUCATION_STATUS_LABEL[item.education_status]}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => openEdit(item)}
                          className="btn-secondary py-1 px-3 text-xs"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="px-3 py-1 text-xs text-red-400 hover:text-red-300 transition-colors"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="card space-y-4">
            <h2 className="text-lg font-semibold text-dark-100 mb-2">
              {form.id ? 'Editar formação' : 'Nova formação'}
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="degree_level" className="label">Nível de formação *</label>
                <select
                  id="degree_level"
                  value={form.degree_level}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      degree_level: e.target.value as DegreeLevel | '',
                      degree_sub_level: '',
                    })
                  }
                  required
                  className="input-field"
                >
                  <option value="">Selecione...</option>
                  {DEGREE_LEVEL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              {form.degree_level === 'tertiary' && (
                <div>
                  <label htmlFor="degree_sub_level" className="label">Grau *</label>
                  <select
                    id="degree_sub_level"
                    value={form.degree_sub_level}
                    onChange={(e) =>
                      setForm({ ...form, degree_sub_level: e.target.value as DegreeSubLevel | '' })
                    }
                    required
                    className="input-field"
                  >
                    <option value="">Selecione...</option>
                    {DEGREE_SUB_LEVEL_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="education_status" className="label">Status *</label>
                <select
                  id="education_status"
                  value={form.education_status}
                  onChange={(e) =>
                    setForm({ ...form, education_status: e.target.value as EducationStatus | '' })
                  }
                  required
                  className="input-field"
                >
                  <option value="">Selecione...</option>
                  {EDUCATION_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div className={form.degree_level === 'tertiary' ? 'md:col-span-2' : ''}>
                <label htmlFor="field_of_study" className="label">Nome do curso *</label>
                <input
                  id="field_of_study"
                  type="text"
                  value={form.field_of_study}
                  onChange={(e) => setForm({ ...form, field_of_study: e.target.value })}
                  placeholder="Engenharia de Software"
                  required
                  className="input-field"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="institution" className="label">Nome da instituição *</label>
                <input
                  id="institution"
                  type="text"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="edu_start_date" className="label">Data de início *</label>
                <input
                  id="edu_start_date"
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="edu_end_date" className="label">Data de conclusão</label>
                <input
                  id="edu_end_date"
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  disabled={form.education_status === 'in_progress'}
                  className="input-field disabled:opacity-50"
                />
              </div>
            </div>

            <div className="flex gap-4 pt-2">
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
              <button type="button" onClick={closeForm} className="btn-secondary">
                Cancelar
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
