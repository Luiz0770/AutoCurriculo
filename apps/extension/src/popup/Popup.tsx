import { useState, useEffect } from 'react';
import { getSession, signIn, signOut } from '../services/authService';

export default function Popup() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fillResult, setFillResult] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const session = await getSession();
      setIsAuthenticated(!!session);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await signIn(email, password);
      setIsAuthenticated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await signOut();
    setIsAuthenticated(false);
  }

  async function handleAutofill() {
    setFillResult(null);
    try {
      // Enviar mensagem para o content script na aba ativa
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        setFillResult('❌ Nenhuma aba ativa encontrada');
        return;
      }

      const response = await chrome.tabs.sendMessage(tab.id, { action: 'AUTOFILL' });
      if (response?.success) {
        setFillResult(`✅ ${response.filledCount} campo(s) preenchido(s)!`);
      } else {
        setFillResult(`⚠️ ${response?.error || 'Nenhum campo encontrado'}`);
      }
    } catch {
      setFillResult('❌ Erro: verifique se a página possui formulários.');
    }
  }

  if (loading) {
    return (
      <div style={styles.container}>
        <p style={styles.loading}>Carregando...</p>
      </div>
    );
  }

  // Tela de Login
  if (!isAuthenticated) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>🚀 AutoCurriculo</h1>
          <p style={styles.subtitle}>Faça login para continuar</p>
        </div>

        <form onSubmit={handleLogin} style={styles.form}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail"
            required
            style={styles.input}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Senha"
            required
            style={styles.input}
          />
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" style={styles.btnPrimary}>
            Entrar
          </button>
        </form>
      </div>
    );
  }

  // Tela Autenticada
  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>🚀 AutoCurriculo</h1>
        <p style={styles.subtitle}>Pronto para preencher!</p>
      </div>

      <button onClick={handleAutofill} style={styles.btnPrimary}>
        ⚡ Autofill
      </button>

      {fillResult && <p style={styles.result}>{fillResult}</p>}

      <button onClick={handleLogout} style={styles.btnSecondary}>
        Sair
      </button>
    </div>
  );
}

// Inline styles (sem necessidade de CSS externo no popup)
const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: '400px',
  },
  header: {
    textAlign: 'center',
    marginBottom: '8px',
  },
  title: {
    fontSize: '22px',
    fontWeight: 700,
    background: 'linear-gradient(135deg, #60a5fa, #4ade80)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: '13px',
    marginTop: '4px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  input: {
    padding: '12px 16px',
    background: '#1e293b',
    border: '1px solid #334155',
    borderRadius: '12px',
    color: '#f1f5f9',
    fontSize: '14px',
    outline: 'none',
  },
  btnPrimary: {
    padding: '14px',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '15px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  btnSecondary: {
    padding: '10px',
    background: 'transparent',
    color: '#94a3b8',
    border: '1px solid #334155',
    borderRadius: '12px',
    fontSize: '13px',
    cursor: 'pointer',
    marginTop: 'auto',
  },
  error: {
    color: '#f87171',
    fontSize: '13px',
    textAlign: 'center',
  },
  result: {
    textAlign: 'center',
    fontSize: '14px',
    padding: '12px',
    background: '#1e293b',
    borderRadius: '12px',
  },
  loading: {
    textAlign: 'center',
    color: '#94a3b8',
    marginTop: '40px',
  },
};
