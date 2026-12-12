import React from 'react';
import { LogOut } from 'lucide-react';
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
      label: isVotante && user.ha_votado ? 'Comprobante' : 'Cabina de Voto',
      show: isVotante,
    },
    { id: 'resultados', label: 'Escrutinio', show: true },
    { id: 'admin', label: 'Administración', show: isAdmin },
  ].filter((item) => item.show);

  const isOpen = proceso?.estado === 'ABIERTO' && proceso?.horario_abierto;
  const statusLabel = isOpen
    ? 'JORNADA ABIERTA'
    : proceso?.estado === 'CERRADO'
      ? 'PROCESO CERRADO'
      : 'CONFIGURACIÓN';

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E2E2DB] bg-[#F6F6F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        {/* Minimalist institutional wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="flex items-center gap-3 py-3.5 text-left"
        >
          <span className="h-4 w-[3px] bg-[#9B1C1C]" aria-hidden="true" />
          <div className="flex items-baseline gap-2.5">
            <span className="text-[15px] font-semibold tracking-tight text-[#141413]">
              UCE Electoral
            </span>
            <span className="hidden font-mono-tabular text-[11px] text-[#66655D] sm:inline">
              2026–2027
            </span>
          </div>
        </button>

        {/* Text-only hairline navigation */}
        <nav className="flex items-center gap-1 overflow-x-auto sm:gap-5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative whitespace-nowrap px-2 py-4 text-[13px] font-medium transition ${
                  active ? 'text-[#141413]' : 'text-[#6B6A62] hover:text-[#141413]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-1 bottom-0 h-[2px] bg-[#141413]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: restrained live indicator + session */}
        <div className="flex shrink-0 items-center gap-3 py-2.5">
          {proceso && (
            <div className="hidden items-center gap-2 border-r border-[#E2E2DB] pr-3 md:flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isOpen
                    ? 'bg-[#15803D]'
                    : proceso.estado === 'CERRADO'
                      ? 'bg-[#66655D]'
                      : 'bg-[#B45309]'
                }`}
              />
              <span className="font-mono-tabular text-[10px] font-medium tracking-[0.08em] text-[#57564F]">
                {statusLabel}
              </span>
            </div>
          )}

          {user ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-medium leading-tight text-[#141413]">
                  {user.role === 'VOTANTE'
                    ? `${user.nombres.split(' ')[0]} ${user.apellidos.split(' ')[0]}`
                    : user.username}
                </p>
                <p className="font-mono-tabular text-[10px] text-[#66655D]">
                  {user.role === 'VOTANTE'
                    ? `${user.sede_codigo} · M${user.mesa_numero} (${user.rango_mesa})`
                    : user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setActiveTab('inicio');
                }}
                title="Cerrar sesión"
                className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#E2E2DB] bg-white text-[#57564F] hover:border-[#141413] hover:text-[#141413]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <span className="hidden font-mono-tabular text-[11px] text-[#66655D] sm:inline">
              CONSULTA PÚBLICA
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
