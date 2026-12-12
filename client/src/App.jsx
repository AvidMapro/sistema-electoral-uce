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
      <div className="flex min-h-screen items-center justify-center bg-white font-mono-tech text-xs uppercase tracking-widest text-[#71717A]">
        Iniciando UCE:voto…
      </div>
    );
  }

  const isAdmin = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
  const isVotante = user && user.role === 'VOTANTE';

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0A0A0A]">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-8 sm:px-8">
        {activeTab === 'inicio' && <HomePage onNavigate={setActiveTab} />}
        {activeTab === 'candidatos' && <CandidatosPage onNavigate={setActiveTab} />}
        {activeTab === 'sedes' && <SedesMesasPage />}
        {activeTab === 'votar' &&
          (isVotante ? <VotacionPage /> : <HomePage onNavigate={setActiveTab} />)}
        {activeTab === 'resultados' && <ResultadosPage />}
        {activeTab === 'admin' &&
          (isAdmin ? <AdminPage onNavigate={setActiveTab} /> : <HomePage onNavigate={setActiveTab} />)}
      </main>

      <footer className="no-print mt-12 border-t border-[#F4F4F5] bg-white">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-2 px-5 py-6 text-xs text-[#71717A] sm:px-8">
          <span className="font-display font-medium text-[#0A0A0A]">
            UCE:voto <span className="font-sans font-normal text-[#71717A]">· Desarrollo de Sistemas de Información</span>
          </span>
          <span className="font-mono-tech text-[11px]">GRUPO #1 · QUITO &amp; EL VALLE · 8 MESAS</span>
        </div>
      </footer>
    </div>
  );
}
