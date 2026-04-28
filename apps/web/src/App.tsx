import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PersonalDataForm from './pages/PersonalDataForm';
import ExperiencesPage from './pages/ExperiencesPage';
import EducationPage from './pages/EducationPage';
import SkillsPage from './pages/SkillsPage';

function App() {
  return (
    <div className="min-h-screen bg-dark-950">
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/personal-data" element={<PersonalDataForm />} />
        <Route path="/experiences" element={<ExperiencesPage />} />
        <Route path="/education" element={<EducationPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        {/* Compat: rota antiga /resume aponta para o formulário de dados pessoais */}
        <Route path="/resume" element={<Navigate to="/personal-data" replace />} />
      </Routes>
    </div>
  );
}

export default App;
