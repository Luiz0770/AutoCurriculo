import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  getEducation,
  createEducation,
  updateEducation,
  deleteEducation,
} from '../services/resumeService';
import type { Education, DegreeLevel } from '@autocurriculo/shared';

const DEGREE_LEVEL_OPTIONS: { value: DegreeLevel; label: string }[] = [
  { value: 'ensino_fundamental', label: 'Ensino Fundamental' },
  { value: 'ensino_medio', label: 'Ensino Médio' },
  { value: 'ensino_tecnico', label: 'Ensino Técnico' },
  { value: 'graduacao', label: 'Graduação' },
  { value: 'pos_graduacao', label: 'Pós-Graduação' },
  { value: 'mestrado', label: 'Mestrado' },
  { value: 'doutorado', label: 'Doutorado' },
  { value: 'mba', label: 'MBA' },
  { value: 'outros', label: 'Outros' },
];

const DEGREE_LEVEL_LABEL: Record<DegreeLevel, string> = Object.fromEntries(
  DEGREE_LEVEL_OPTIONS.map((o) => [o.value, o.label])
) as Record<DegreeLevel, string>;

interface FormState {
  id?: string;
  degree_level: DegreeLevel | '';
  field_of_study: string;
  institution: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

const EMPTY_FORM: FormState = {
  degree_level: '',
  field_of_study: '',
  institution: '',
  start_date: '',
  end_date: '',
  is_current: false,
};

function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  const [year, month] = value.split('-');
  return `${month}/${year}`;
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
      field_of_study: item.field_of_study ?? '',
      institution: item.institution,
      start_date: item.start_date,
      end_date: item.end_date ?? '',
      is_current: item.is_current,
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
      const payload = {
        // `degree` permanece como texto (mantém compat com schema NOT NULL)
        degree: form.degree_level
          ? DEGREE_LEVEL_LABEL[form.degree_level as DegreeLevel]
          : '',
        degree_level: form.degree_level || null,
        field_of_study: form.field_of_study || null,
        institution: form.institution,
        start_date: form.start_date,
        end_date: form.is_current ? null : (form.end_date || null),
        is_current: form.is_current,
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
                        {item.degree_level && (
                          <p className="text-dark-400 text-sm mt-1">
                            {DEGREE_LEVEL_LABEL[item.degree_level as DegreeLevel]}
                          </p>
                        )}
                        <p className="text-dark-500 text-sm mt-1">
                          {formatDate(item.start_date)} —{' '}
                          {item.is_current ? 'Em andamento' : formatDate(item.end_date)}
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
                    setForm({ ...form, degree_level: e.target.value as DegreeLevel | '' })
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

              <div>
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
                  disabled={form.is_current}
                  className="input-field disabled:opacity-50"
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-2">
                <input
                  id="edu_is_current"
                  type="checkbox"
                  checked={form.is_current}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      is_current: e.target.checked,
                      end_date: e.target.checked ? '' : form.end_date,
                    })
                  }
                  className="w-4 h-4 accent-primary-500"
                />
                <label htmlFor="edu_is_current" className="text-sm text-dark-200">
                  Está ativo (em andamento)
                </label>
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
