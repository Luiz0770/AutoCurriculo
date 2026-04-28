import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import {
  updateProfile,
  upsertResumeSummary,
  getProfile,
  getResumeSummary,
} from '../services/resumeService';
import type { Gender, MaritalStatus } from '@autocurriculo/shared';

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'feminino', label: 'Feminino' },
  { value: 'nao_binario', label: 'Não-binário' },
  { value: 'outro', label: 'Outro' },
  { value: 'prefiro_nao_informar', label: 'Prefiro não informar' },
];

const MARITAL_STATUS_OPTIONS: { value: MaritalStatus; label: string }[] = [
  { value: 'solteiro', label: 'Solteiro(a)' },
  { value: 'casado', label: 'Casado(a)' },
  { value: 'divorciado', label: 'Divorciado(a)' },
  { value: 'viuvo', label: 'Viúvo(a)' },
  { value: 'separado', label: 'Separado(a)' },
  { value: 'uniao_estavel', label: 'União Estável' },
];

export default function PersonalDataForm() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Identificação
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [cpf, setCpf] = useState('');
  const [gender, setGender] = useState<Gender | ''>('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | ''>('');

  // Contato
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Endereço
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [addressNumber, setAddressNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('Brasil');

  // Resumo
  const [summary, setSummary] = useState('');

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
          setFirstName(profile.first_name ?? '');
          setLastName(profile.last_name ?? '');
          setBirthDate(profile.birth_date ?? '');
          setCpf(profile.cpf ?? '');
          setGender((profile.gender as Gender) ?? '');
          setMaritalStatus((profile.marital_status as MaritalStatus) ?? '');
          setEmail(profile.email ?? user.email ?? '');
          setPhone(profile.phone ?? '');
          setLinkedinUrl(profile.linkedin_url ?? '');
          setCep(profile.cep ?? '');
          setStreet(profile.street ?? '');
          setAddressNumber(profile.address_number ?? '');
          setComplement(profile.complement ?? '');
          setNeighborhood(profile.neighborhood ?? '');
          setCity(profile.city ?? '');
          setState(profile.state ?? '');
          setCountry(profile.country ?? 'Brasil');
        } else {
          setEmail(user.email ?? '');
        }

        if (resumeSummary) {
          setSummary(resumeSummary.summary ?? '');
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
          first_name: firstName || null,
          last_name: lastName || null,
          email,
          birth_date: birthDate || null,
          cpf: cpf ? cpf.replace(/\D/g, '') : null,
          gender: gender || null,
          marital_status: maritalStatus || null,
          phone: phone || null,
          linkedin_url: linkedinUrl || null,
          cep: cep ? cep.replace(/\D/g, '') : null,
          street: street || null,
          address_number: addressNumber || null,
          complement: complement || null,
          neighborhood: neighborhood || null,
          city: city || null,
          state: state || null,
          country: country || null,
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
      <header className="border-b border-dark-800 bg-dark-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-dark-400 hover:text-dark-200 transition-colors flex items-center gap-2"
          >
            ← Voltar
          </button>
          <h1 className="text-lg font-semibold text-dark-100">Dados Pessoais</h1>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <form onSubmit={handleSave} className="space-y-8">
          {/* Identificação */}
          <section className="card">
            <h2 className="text-lg font-semibold text-dark-100 mb-6 flex items-center gap-2">
              👤 Identificação
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="label">Nome *</label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="João"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="lastName" className="label">Sobrenome *</label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Silva"
                  required
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="birthDate" className="label">Data de Nascimento</label>
                <input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="cpf" className="label">CPF</label>
                <input
                  id="cpf"
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  maxLength={14}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="gender" className="label">Sexo</label>
                <select
                  id="gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender | '')}
                  className="input-field"
                >
                  <option value="">Selecione...</option>
                  {GENDER_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="maritalStatus" className="label">Estado Civil</label>
                <select
                  id="maritalStatus"
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus | '')}
                  className="input-field"
                >
                  <option value="">Selecione...</option>
                  {MARITAL_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Contato */}
          <section className="card">
            <h2 className="text-lg font-semibold text-dark-100 mb-6 flex items-center gap-2">
              📞 Contato
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="emailField" className="label">E-mail *</label>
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

              <div className="md:col-span-2">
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

          {/* Endereço */}
          <section className="card">
            <h2 className="text-lg font-semibold text-dark-100 mb-6 flex items-center gap-2">
              🏠 Endereço
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="cep" className="label">CEP</label>
                <input
                  id="cep"
                  type="text"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  placeholder="00000-000"
                  maxLength={9}
                  className="input-field"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="street" className="label">Endereço</label>
                <input
                  id="street"
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Rua, Avenida..."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="addressNumber" className="label">Número</label>
                <input
                  id="addressNumber"
                  type="text"
                  value={addressNumber}
                  onChange={(e) => setAddressNumber(e.target.value)}
                  placeholder="123"
                  className="input-field"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="complement" className="label">Complemento</label>
                <input
                  id="complement"
                  type="text"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Apto, Bloco..."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="neighborhood" className="label">Bairro</label>
                <input
                  id="neighborhood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Centro"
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
                  maxLength={2}
                  className="input-field uppercase"
                />
              </div>

              <div className="md:col-span-3">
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

          <div className="flex gap-4">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Salvando...' : 'Salvar Dados Pessoais'}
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
