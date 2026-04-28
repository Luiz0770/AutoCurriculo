import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  getExperiences,
  createExperience,
  updateExperience,
  deleteExperience,
} from '../services/resumeService';
import type { Experience } from '@autocurriculo/shared';

interface FormState {
  id?: string;
  company: string;
  role: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  salary: string;
}

const EMPTY_FORM: FormState = {
  company: '',
  role: '',
  start_date: '',
  end_date: '',
  is_current: false,
  description: '',
  salary: '',
};

function formatBRL(value: number | null | undefined): string {
  if (value == null) return '-';
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  const [year, month] = value.split('-');
  return `${month}/${year}`;
}

export default function ExperiencesPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<Experience[]>([]);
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
    const data = await getExperiences();
    setItems(data);
  }

  function openCreate() {
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function openEdit(exp: Experience) {
    setForm({
      id: exp.id,
      company: exp.company,
      role: exp.role,
      start_date: exp.start_date,
      end_date: exp.end_date ?? '',
      is_current: exp.is_current,
      description: exp.description ?? '',
      salary: exp.salary != null ? String(exp.salary) : '',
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
        company: form.company,
        role: form.role,
        start_date: form.start_date,
        end_date: form.is_current ? null : (form.end_date || null),
        is_current: form.is_current,
        description: form.description || null,
        salary: form.salary ? Number(form.salary.replace(',', '.')) : null,
      };

      if (form.id) {
        await updateExperience(form.id, payload);
      } else {
        await createExperience(payload);
      }

      await reload();
      closeForm();
      setMessage({ type: 'success', text: 'Experiência salva com sucesso!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar experiência',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esta experiência?')) return;
    try {
      await deleteExperience(id);
      await reload();
      setMessage({ type: 'success', text: 'Experiência removida.' });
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
          <h1 className="text-lg font-semibold text-dark-100">Experiências Profissionais</h1>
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

        {/* Lista */}
        {!showForm && (
          <>
            <div className="flex justify-between items-center mb-6">
              <p className="text-dark-400 text-sm">
                {items.length} experiência(s) cadastrada(s)
              </p>
              <button onClick={openCreate} className="btn-primary py-2 px-4 text-sm">
                + Adicionar
              </button>
            </div>

            {items.length === 0 ? (
              <div className="card text-center py-12">
                <p className="text-dark-400">Nenhuma experiência cadastrada.</p>
                <button onClick={openCreate} className="btn-primary mt-4">
                  Adicionar primeira experiência
                </button>
              </div>
            ) : (
              <ul className="space-y-4">
                {items.map((exp) => (
                  <li key={exp.id} className="card">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-dark-100">{exp.role}</h3>
                        <p className="text-dark-300">{exp.company}</p>
                        <p className="text-dark-500 text-sm mt-1">
                          {formatDate(exp.start_date)} —{' '}
                          {exp.is_current ? 'Atual' : formatDate(exp.end_date)}
                        </p>
                        {exp.salary != null && (
                          <p className="text-dark-500 text-sm mt-1">
                            Salário: {formatBRL(exp.salary)}
                          </p>
                        )}
                        {exp.description && (
                          <p className="text-dark-400 text-sm mt-2 whitespace-pre-line">
                            {exp.description}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => openEdit(exp)}
                          className="btn-secondary py-1 px-3 text-xs"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(exp.id)}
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

        {/* Formulário */}
        {showForm && (
          <form onSubmit={handleSubmit} className="card space-y-4">
            <h2 className="text-lg font-semibold text-dark-100 mb-2">
              {form.id ? 'Editar experiência' : 'Nova experiência'}
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="company" className="label">Nome da empresa *</label>
                <input
                  id="company"
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  required
                  className="input-field"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="role" className="label">Cargo *</label>
                <input
                  id="role"
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="start_date" className="label">Data de início *</label>
                <input
                  id="start_date"
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="end_date" className="label">Data de conclusão</label>
                <input
                  id="end_date"
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  disabled={form.is_current}
                  className="input-field disabled:opacity-50"
                />
              </div>

              <div className="md:col-span-2 flex items-center gap-2">
                <input
                  id="is_current"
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
                <label htmlFor="is_current" className="text-sm text-dark-200">
                  Está ativo (trabalho atual)
                </label>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="description" className="label">Descrição das atividades</label>
                <textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={4}
                  className="input-field resize-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="salary" className="label">Salário (R$)</label>
                <input
                  id="salary"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="5000.00"
                  className="input-field"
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
