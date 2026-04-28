import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { useResume } from '../hooks/useResume';
import type { UserProfile } from '@autocurriculo/shared';

export default function Dashboard() {
  const navigate = useNavigate();
  const { resume, loading, error } = useResume();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (resume?.profile) {
      setUser(resume.profile);
    }
  }, [resume]);

  // Verificar autenticação
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) navigate('/login');
    });
  }, [navigate]);

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate('/login');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-dark-400 text-lg">Carregando...</div>
      </div>
    );
  }

  const greetingName =
    user?.first_name || user?.full_name?.split(' ')[0] || 'Usuário';

  const totalSkills =
    (resume?.skills.length ?? 0) +
    (resume?.languages.length ?? 0) +
    (resume?.certificates.length ?? 0);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-dark-800 bg-dark-950/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
            AutoCurriculo
          </h1>
          <button onClick={handleLogout} className="btn-secondary text-sm py-2 px-4">
            Sair
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-10">
        {/* Greeting */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-dark-50">
            Olá, {greetingName} 👋
          </h2>
          <p className="text-dark-400 mt-1">
            Gerencie seu currículo e preencha vagas automaticamente.
          </p>
        </div>

        {error && (
          <div className="p-4 mb-6 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
            {error}
          </div>
        )}

        {/* Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Dados Pessoais */}
          <div
            className="card group hover:border-primary-500/30 transition-colors cursor-pointer"
            onClick={() => navigate('/personal-data')}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center text-primary-400">
                👤
              </div>
              <h3 className="font-semibold text-dark-100">Dados Pessoais</h3>
            </div>
            <p className="text-dark-400 text-sm">
              {user?.first_name || user?.full_name ? '✅ Preenchido' : '⚠️ Pendente'}
            </p>
          </div>

          {/* Experiências */}
          <div
            className="card group hover:border-primary-500/30 transition-colors cursor-pointer"
            onClick={() => navigate('/experiences')}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-accent-500/10 flex items-center justify-center text-accent-400">
                💼
              </div>
              <h3 className="font-semibold text-dark-100">Experiências</h3>
            </div>
            <p className="text-dark-400 text-sm">
              {resume?.experiences.length
                ? `${resume.experiences.length} experiência(s)`
                : '⚠️ Nenhuma cadastrada'}
            </p>
          </div>

          {/* Formação */}
          <div
            className="card group hover:border-primary-500/30 transition-colors cursor-pointer"
            onClick={() => navigate('/education')}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center text-primary-400">
                🎓
              </div>
              <h3 className="font-semibold text-dark-100">Formação</h3>
            </div>
            <p className="text-dark-400 text-sm">
              {resume?.education.length
                ? `${resume.education.length} formação(ões)`
                : '⚠️ Nenhuma cadastrada'}
            </p>
          </div>

          {/* Habilidades (idiomas + certificados + skills) */}
          <div
            className="card group hover:border-primary-500/30 transition-colors cursor-pointer"
            onClick={() => navigate('/skills')}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-accent-500/10 flex items-center justify-center text-accent-400">
                ⚡
              </div>
              <h3 className="font-semibold text-dark-100">Habilidades</h3>
            </div>
            <p className="text-dark-400 text-sm">
              {totalSkills > 0
                ? `${resume?.languages.length ?? 0} idioma(s) · ${resume?.certificates.length ?? 0} cert. · ${resume?.skills.length ?? 0} hab.`
                : '⚠️ Nenhuma cadastrada'}
            </p>
          </div>

          {/* Resumo Profissional */}
          <div
            className="card group hover:border-primary-500/30 transition-colors cursor-pointer"
            onClick={() => navigate('/personal-data')}
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center text-primary-400">
                📝
              </div>
              <h3 className="font-semibold text-dark-100">Resumo Profissional</h3>
            </div>
            <p className="text-dark-400 text-sm">
              {resume?.summary ? '✅ Preenchido' : '⚠️ Pendente'}
            </p>
          </div>

          {/* Extensão Chrome */}
          <div className="card border-dashed border-dark-700 hover:border-primary-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-dark-700/50 flex items-center justify-center text-dark-300">
                🧩
              </div>
              <h3 className="font-semibold text-dark-300">Extensão Chrome</h3>
            </div>
            <p className="text-dark-500 text-sm">
              Instale a extensão para preencher vagas automaticamente.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
