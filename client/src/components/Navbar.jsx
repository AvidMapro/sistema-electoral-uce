import React from 'react';
import {
  Vote,
  Users,
  MapPin,
  BarChart3,
  ShieldCheck,
  LogOut,
  Home,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, procesoInfo, logout } = useAuth();
  const proceso = procesoInfo?.proceso;

  const isAdmin = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
  const isVotante = user && user.role === 'VOTANTE';

  const navItems = [
    { id: 'inicio', label: 'Inicio', icon: Home, show: true },
    { id: 'candidatos', label: 'Candidatos', icon: Users, show: true },
    { id: 'sedes', label: 'Sedes y Mesas', icon: MapPin, show: true },
    { id: 'votar', label: isVotante && user.ha_votado ? 'Comprobante' : 'Votar', icon: Vote, show: isVotante },
    { id: 'resultados', label: 'Resultados', icon: BarChart3, show: true },
    { id: 'admin', label: 'Administración', icon: ShieldCheck, show: isAdmin },
  ].filter((item) => item.show);

  const badgeEstado =
    proceso?.estado === 'ABIERTO' && proceso?.horario_abierto
      ? { text: 'Proceso Abierto', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
      : proceso?.estado === 'CERRADO'
        ? { text: 'Proceso Cerrado', cls: 'bg-slate-200 text-slate-800 border-slate-300' }
        : { text: 'En Configuración', cls: 'bg-amber-100 text-amber-800 border-amber-200' };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setActiveTab('inicio')}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
            <Vote className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                Sistema Electoral UCE
              </span>
              {proceso && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeEstado.cls}`}
                >
                  {proceso.estado === 'ABIERTO' && proceso.horario_abierto ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                  {badgeEstado.text}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Quito &amp; El Valle · 8 Mesas · 1 Presidente + 8 Directores
            </p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-900">
                  {user.role === 'VOTANTE'
                    ? `${user.nombres} ${user.apellidos}`
                    : user.nombre_completo}
                </p>
                <p className="text-[11px] text-slate-500">
                  {user.role === 'VOTANTE'
                    ? `${user.sede_nombre} · ${user.mesa_nombre} (${user.rango_mesa})`
                    : `Rol: ${user.role}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setActiveTab('inicio');
                }}
                title="Cerrar sesión"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
              Acceso público
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
