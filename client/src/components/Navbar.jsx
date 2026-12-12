import React from 'react';
import { LogOut, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, procesoInfo, logout } = useAuth();
  const proceso = procesoInfo?.proceso;

  const isAdmin = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
  const isVotante = user && user.role === 'VOTANTE';

  const navItems = [
    { id: 'inicio', label: 'Inicio', show: true },
    { id: 'candidatos', label: 'Candidaturas', show: true },
    { id: 'sedes', label: 'Sedes y Mesas', show: true },
    {
      id: 'votar',
      label: isVotante && user.ha_votado ? 'Comprobante' : 'Cabina',
      show: isVotante,
    },
    { id: 'resultados', label: 'Escrutinio', show: true },
    { id: 'admin', label: 'Tribunal', show: isAdmin },
  ].filter((item) => item.show);

  const isOpen = proceso?.estado === 'ABIERTO' && proceso?.horario_abierto;

  return (
    <header className="no-print sticky top-0 z-40 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        {/* Left: geometric emblem + details.so-style soft pill navigation */}
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            className="flex items-center gap-2.5 text-left"
            title="UCE Electoral"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="8" fill="#0A0A0A" />
              <rect x="7" y="8" width="14" height="2.6" rx="1.3" fill="#D9F99D" />
              <path
                d="M9 13.5H19V18.5C19 19.6 18.1 20.5 17 20.5H11C9.9 20.5 9 19.6 9 18.5V13.5Z"
                fill="#FFFFFF"
              />
            </svg>
            <span className="font-display text-[17px] font-semibold tracking-tight text-[#0A0A0A]">
              UCE<span className="text-[#71717A]">:voto</span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-medium ${
                    active
                      ? 'bg-[#F4F4F5] text-[#0A0A0A]'
                      : 'text-[#52525B] hover:bg-[#F4F4F5]/70 hover:text-[#0A0A0A]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: status + session pills */}
        <div className="flex items-center gap-2">
          {proceso && (
            <span
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono-tech text-[11px] font-medium sm:inline-flex ${
                isOpen
                  ? 'bg-[#0A0A0A] text-[#D9F99D]'
                  : 'bg-[#F4F4F5] text-[#52525B]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOpen ? 'bg-[#D9F99D]' : 'bg-[#71717A]'
                }`}
              />
              {isOpen ? 'ABIERTO' : proceso.estado}
            </span>
          )}

          {user ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden rounded-full bg-[#F4F4F5] px-3.5 py-1.5 text-xs font-medium text-[#0A0A0A] sm:inline-block">
                {user.role === 'VOTANTE'
                  ? `${user.nombres.split(' ')[0]} · M${user.mesa_numero}`
                  : user.username}
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setActiveTab('inicio');
                }}
                title="Cerrar sesión"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F5] text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('inicio')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#27272A]"
            >
              Acceder
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile pill nav strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-t border-[#F4F4F5] px-5 py-2 md:hidden">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                active ? 'bg-[#0A0A0A] text-white' : 'bg-[#F4F4F5] text-[#52525B]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
