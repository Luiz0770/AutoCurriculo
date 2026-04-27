# AutoCurriculo

> Sistema que centraliza dados do currículo e automatiza o preenchimento de formulários em plataformas de vagas de emprego.

---

## Visão Geral

O AutoCurriculo elimina a necessidade de preencher manualmente os mesmos dados em cada plataforma de emprego. O sistema é composto por duas partes principais:

- **Aplicação Web** — fonte única de verdade para os dados do currículo do usuário.
- **Extensão de Navegador** — recupera esses dados e preenche automaticamente os formulários nas plataformas de vagas.

---

## Problema

Candidatos a vagas enfrentam os seguintes problemas:

- Preenchimento repetitivo de dados em múltiplas plataformas
- Falta de sincronização entre os portais de emprego
- Processo de candidatura demorado
- Necessidade frequente de atualizar as mesmas informações em sistemas diferentes

**Plataformas-alvo:**

| Plataforma | Suporte |
|------------|---------|
| Gupy       | Prioridade (MVP) |
| LinkedIn   | Planejado |
| Catho      | Planejado |
| InfoJobs   | Planejado |

---

## Solução

- Modelo de dados centralizado para informações do currículo
- Armazenamento persistente e estruturado via Supabase
- Extensão Chrome capaz de:
  - Ler os dados armazenados do usuário
  - Detectar campos em formulários de plataformas de vagas
  - Preencher automaticamente esses campos

---

## Arquitetura

```
┌─────────────────────┐        ┌──────────────────┐
│    Aplicação Web     │◄──────►│    Supabase      │
│  (React + Vite)     │        │  (PostgreSQL +   │
└─────────────────────┘        │   Auth + API)    │
                                └────────┬─────────┘
                                         │
                                ┌────────▼─────────┐
                                │ Extensão Chrome  │
                                │  (Manifest v3)   │
                                └──────────────────┘
```

### Fluxo de dados

1. Usuário insere e atualiza dados na Aplicação Web
2. Dados são persistidos no Supabase (PostgreSQL)
3. Extensão autentica o usuário e busca os dados
4. Extensão injeta scripts nas páginas de vagas
5. Scripts mapeiam e preenchem os campos com os dados armazenados

---

## Stack de Tecnologias

### Aplicação Web
- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [TailwindCSS](https://tailwindcss.com/)

### Backend
- [Supabase](https://supabase.com/) — PostgreSQL, Auth, Realtime

### Extensão de Navegador
- TypeScript
- Chrome Extensions API (Manifest v3)

---

## Estrutura do Projeto

```
autocurriculo/
├── apps/
│   ├── web/                  # Aplicação web (React + Vite)
│   └── extension/            # Extensão Chrome (Manifest v3)
├── packages/
│   └── shared/               # Tipos, cliente Supabase e utilitários compartilhados
├── package.json
└── pnpm-workspace.yaml
```

---

## Funcionalidades (Escopo MVP)

### Aplicação Web
- [x] Autenticação de usuário (cadastro / login via Supabase Auth)
- [x] Criação e edição de currículo
- [x] Formulários estruturados (experiências, habilidades, educação)
- [x] Persistência de dados via Supabase
- [ ] Validação e normalização de dados

### Extensão Chrome
- [x] Autenticação via Supabase
- [x] Busca dos dados do currículo no backend
- [x] Injeção de content scripts nas páginas
- [x] Identificação de campos nos formulários
- [x] Preenchimento automático via mapeamento de campos
- [x] Botão manual de acionamento ("Autofill")

---

## Fluxos de Uso

### Configuração inicial
1. Usuário acessa a aplicação web
2. Cria uma conta via Supabase Auth
3. Preenche o formulário com os dados do currículo
4. Dados são salvos no banco de dados

### Uso do Autofill
1. Usuário instala a extensão no Chrome
2. Autentica com a mesma conta
3. Navega até uma página de candidatura
4. Abre o popup da extensão
5. Clica em **"Autofill"**
6. Extensão preenche os campos detectados

### Atualização de dados
1. Usuário atualiza o currículo na aplicação web
2. Dados são persistidos no Supabase
3. Na próxima utilização, a extensão busca a versão mais recente

---

## Limitações conhecidas (MVP)

- Sem integração direta com APIs externas das plataformas
- Dependência da estrutura do DOM (sujeita a alterações)
- Campos dinâmicos (dropdowns, componentes customizados) podem exigir tratamento especial
- CAPTCHA e proteções anti-bot não são tratados

---

## Fora do escopo (MVP)

- Automação completa de candidaturas
- Otimização de currículo com IA (escopo futuro)
- Suporte mobile

---

## Melhorias Futuras

- Detecção avançada de campos com NLP
- Personalização de currículo por vaga com IA
- Suporte a plataformas adicionais
- Versionamento de currículos
- Upload e parsing de PDF
- Sugestões inteligentes baseadas na descrição da vaga

---

## Status

**MVP / Alpha — em desenvolvimento**
