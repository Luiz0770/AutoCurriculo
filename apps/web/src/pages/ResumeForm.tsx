import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  updateProfile,
  upsertResumeSummary,
  getProfile,
  getResumeSummary,
} from '../services/resumeService';

export default function ResumeForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('Brasil');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [summary, setSummary] = useState('');

  // Carregar dados existentes
  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        const [profile, resumeSummary] = await Promise.all([
          getProfile(),
          getResumeSummary(),
        ]);

        if (profile) {
          setFullName(profile.full_name || '');
          setEmail(profile.email || '');
          setPhone(profile.phone || '');
          setCity(profile.city || '');
          setState(profile.state || '');
          setCountry(profile.country || 'Brasil');
          setLinkedinUrl(profile.linkedin_url || '');
        } else {
          setEmail(user.email || '');
        }

        if (resumeSummary) {
          setSummary(resumeSummary.summary || '');
        }
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [navigate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await Promise.all([
        updateProfile({
          full_name: fullName,
          email,
          phone: phone || undefined,
          city: city || undefined,
          state: state || undefined,
          country: country || undefined,
          linkedin_url: linkedinUrl || undefined,
        }),
        summary ? upsertResumeSummary(summary) : Promise.resolve(),
      ]);

      setMessage({ type: 'success', text: 'Dados salvos com sucesso!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar dados',
      });
    } finally {
      setSaving(false);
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
      {/* Header */}
      <header className="border-b border-dark-800 bg-dark-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-dark-400 hover:text-dark-200 transition-colors flex items-center gap-2"
          >
            ← Voltar
          </button>
          <h1 className="text-lg font-semibold text-dark-100">Meu Currículo</h1>
          <div className="w-16" /> {/* Spacer */}
        </div>
      </header>

      {/* Form */}
      <main className="max-w-3xl mx-auto px-6 py-10">
        <form onSubmit={handleSave} className="space-y-8">
          {/* Dados Pessoais */}
          <section className="card">
            <h2 className="text-lg font-semibold text-dark-100 mb-6 flex items-center gap-2">
              👤 Dados Pessoais
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label htmlFor="fullName" className="label">Nome completo</label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Seu nome completo"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="emailField" className="label">E-mail</label>
                <input
                  id="emailField"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="phone" className="label">Telefone</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="city" className="label">Cidade</label>
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="São Paulo"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="state" className="label">Estado</label>
                <input
                  id="state"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="SP"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="country" className="label">País</label>
                <input
                  id="country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Brasil"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="linkedin" className="label">LinkedIn</label>
                <input
                  id="linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="input-field"
                />
              </div>
            </div>
          </section>

          {/* Resumo Profissional */}
          <section className="card">
            <h2 className="text-lg font-semibold text-dark-100 mb-6 flex items-center gap-2">
              📝 Resumo Profissional
            </h2>
            <div>
              <label htmlFor="summary" className="label">Objetivo / Resumo</label>
              <textarea
                id="summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Descreva brevemente seu objetivo profissional e principais qualificações..."
                rows={5}
                className="input-field resize-none"
              />
            </div>
          </section>

          {/* Feedback */}
          {message && (
            <div
              className={`p-4 rounded-xl text-sm ${
                message.type === 'success'
                  ? 'bg-accent-500/10 border border-accent-500/30 text-accent-400'
                  : 'bg-red-500/10 border border-red-500/30 text-red-400'
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Salvando...' : 'Salvar Currículo'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="btn-secondary"
            >
              Cancelar
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
