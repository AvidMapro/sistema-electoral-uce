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
      <div className="flex min-h-screen items-center justify-center bg-[#F6F6F3] font-mono-tabular text-xs uppercase tracking-widest text-[#66655D]">
        Inicializando sistema electoral…
      </div>
    );
  }

  const isAdmin = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
  const isVotante = user && user.role === 'VOTANTE';

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F6F3] text-[#141413]">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:px-8">
        {activeTab === 'inicio' && <HomePage onNavigate={setActiveTab} />}
        {activeTab === 'candidatos' && <CandidatosPage onNavigate={setActiveTab} />}
        {activeTab === 'sedes' && <SedesMesasPage />}
        {activeTab === 'votar' &&
          (isVotante ? <VotacionPage /> : <HomePage onNavigate={setActiveTab} />)}
        {activeTab === 'resultados' && <ResultadosPage />}
        {activeTab === 'admin' &&
          (isAdmin ? <AdminPage onNavigate={setActiveTab} /> : <HomePage onNavigate={setActiveTab} />)}
      </main>

      <footer className="no-print border-t border-[#E2E2DB] bg-[#F6F6F3]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-[11px] text-[#66655D] sm:px-8">
          <span>Universidad Central del Ecuador · Desarrollo de Sistemas de Información</span>
          <span className="font-mono-tabular">GRUPO #1 · QUITO &amp; EL VALLE · 8 MESAS</span>
        </div>
      </footer>
    </div>
  );
}
