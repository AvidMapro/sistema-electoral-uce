import React, { useState } from 'react';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import CandidatosPage from './pages/CandidatosPage.jsx';
import SedesMesasPage from './pages/SedesMesasPage.jsx';
import VotacionPage from './pages/VotacionPage.jsx';
import ResultadosPage from './pages/ResultadosPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

export default function App() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('inicio');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        Iniciando Sistema Electoral Universitario...
      </div>
    );
  }

  const isAdmin = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
  const isVotante = user && user.role === 'VOTANTE';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7">
        {activeTab === 'inicio' && <HomePage onNavigate={setActiveTab} />}
        {activeTab === 'candidatos' && <CandidatosPage onNavigate={setActiveTab} />}
        {activeTab === 'sedes' && <SedesMesasPage />}
        {activeTab === 'votar' &&
          (isVotante ? <VotacionPage /> : <HomePage onNavigate={setActiveTab} />)}
        {activeTab === 'resultados' && <ResultadosPage />}
        {activeTab === 'admin' &&
          (isAdmin ? <AdminPage onNavigate={setActiveTab} /> : <HomePage onNavigate={setActiveTab} />)}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Sistema Web de Presentación de Candidatos, Votación Secreta y Escrutinio Consolidado ·
        Desarrollo de Sistemas de Información (UCE — Grupo #1)
      </footer>
    </div>
  );
}
