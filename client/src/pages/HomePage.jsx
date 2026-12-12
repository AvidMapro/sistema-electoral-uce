import React, { useState } from 'react';
import {
  ShieldCheck,
  Vote,
  Lock,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  KeyRound,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage({ onNavigate }) {
  const { user, procesoInfo, loginVotante, loginAdmin } = useAuth();
  const [mode, setMode] = useState('votante');
  const [cedula, setCedula] = useState('');
  const [clave, setClave] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showDemoHelp, setShowDemoHelp] = useState(false);

  const proceso = procesoInfo?.proceso;
  const stats = procesoInfo?.estadisticas;

  const handleVoterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginVotante(cedula, clave);
      onNavigate('votar');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginAdmin(username, password);
      onNavigate('admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoVoter = (demoCedula) => {
    setMode('votante');
    setCedula(demoCedula);
    setClave('Voto2026!');
    setError('');
  };

  const fillDemoAdmin = (demoUser, demoPass) => {
    setMode('admin');
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 text-white shadow-lg">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Voto Secreto · Un Votante, Un Voto · Voto Cruzado entre Listas
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {proceso?.nombre || 'Sistema Web de Presentación y Votación Electoral'}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {proceso?.descripcion ||
                'Consulte las propuestas de las listas habilitadas, verifique su mesa asignada por apellido en Quito o El Valle y emita su voto de forma única y secreta.'}
            </p>

            {proceso && (
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-slate-200">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-300" />
                  Inicio: {new Date(proceso.fecha_inicio).toLocaleString('es-EC')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                  <Clock className="h-3.5 w-3.5 text-emerald-300" />
                  Cierre: {new Date(proceso.fecha_fin).toLocaleString('es-EC')}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('candidatos')}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow hover:bg-blue-50"
              >
                <Users className="h-4 w-4 text-blue-700" />
                Ver Candidatos y Propuestas
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sedes')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-blue-200" />
                Consultar Sedes y Mesas
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-200">Sedes y Mesas</p>
              <p className="mt-1 text-2xl font-bold">
                {stats?.total_sedes ?? 2} sedes · {stats?.total_mesas ?? 8} mesas
              </p>
              <p className="mt-1 text-xs text-slate-300">Quito (4) y El Valle (4)</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-200">Oferta Electoral</p>
              <p className="mt-1 text-2xl font-bold">
                {stats?.total_listas ?? 4} listas
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {stats?.total_candidatos ?? 36} candidatos (1 Pres. + 8 Dir.)
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-200">Padrón Habilitado</p>
              <p className="mt-1 text-2xl font-bold">{stats?.total_habilitados ?? 0}</p>
              <p className="mt-1 text-xs text-slate-300">
                Participación padrón: {stats?.total_votaron_padron ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-200">Papeletas en Urna</p>
              <p className="mt-1 text-2xl font-bold">{stats?.total_papeletas ?? 0}</p>
              <p className="mt-1 text-xs text-slate-300">Resguardadas sin identidad</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Auth Panel + Electoral Rules */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Login / Active Session Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {user ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Sesión Activa</h2>
                    <p className="text-sm text-slate-600">
                      {user.role === 'VOTANTE'
                        ? `${user.nombres} ${user.apellidos} (C.I. ${user.cedula})`
                        : `${user.nombre_completo} (${user.role})`}
                    </p>
                  </div>
                </div>

                {user.role === 'VOTANTE' ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm space-y-2">
                    <p>
                      <span className="font-semibold text-slate-700">Sede asignada:</span>{' '}
                      {user.sede_nombre}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">Mesa electoral:</span>{' '}
                      {user.mesa_nombre} (Apellidos {user.rango_mesa})
                    </p>
                    <p>
                      <span className="font-semibold text-slate-700">Estado de participación:</span>{' '}
                      {user.ha_votado ? (
                        <span className="font-semibold text-emerald-700">
                          Ya registró su voto (Comprobante {user.comprobante?.codigo_comprobante})
                        </span>
                      ) : (
                        <span className="font-semibold text-blue-700">Habilitado para votar</span>
                      )}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3">
                  {user.role === 'VOTANTE' ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('votar')}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      <Vote className="h-4 w-4" />
                      {user.ha_votado ? 'Ver Mi Comprobante' : 'Ir a la Cabina de Votación'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('admin')}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Ir al Panel de Administración
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('resultados')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Ver Resultados
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('votante');
                      setError('');
                    }}
                    className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                      mode === 'votante'
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Ingreso Votante (Padrón)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('admin');
                      setError('');
                    }}
                    className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                      mode === 'admin'
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Administrador / Operador
                  </button>
                </div>

                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {mode === 'votante' ? (
                  <form onSubmit={handleVoterSubmit} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Número de Cédula
                      </label>
                      <input
                        type="text"
                        required
                        value={cedula}
                        onChange={(e) => setCedula(e.target.value)}
                        placeholder="Ej. 1710000001"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Clave Electoral
                      </label>
                      <input
                        type="password"
                        required
                        value={clave}
                        onChange={(e) => setClave(e.target.value)}
                        placeholder="Ingrese su clave"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 disabled:opacity-60"
                    >
                      <Vote className="h-4 w-4" />
                      {submitting ? 'Verificando padrón...' : 'Ingresar a Votar'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminSubmit} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Usuario Administrativo
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="admin o operador"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Ingrese contraseña"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
                    >
                      <KeyRound className="h-4 w-4" />
                      {submitting ? 'Autenticando...' : 'Acceder al Panel'}
                    </button>
                  </form>
                )}

                {/* Demo Credentials Helper */}
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowDemoHelp((v) => !v)}
                    className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-blue-700"
                  >
                    <span>Credenciales de demostración académica (clic para autocompletar)</span>
                    {showDemoHelp ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  {showDemoHelp && (
                    <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700">
                          <strong>Admin:</strong> <code>admin</code> / <code>Admin2026!</code>
                        </span>
                        <button
                          type="button"
                          onClick={() => fillDemoAdmin('admin', 'Admin2026!')}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-slate-700"
                        >
                          Usar Admin
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700">
                          <strong>Votante Quito (Mesa 1 A–C):</strong> <code>1710000001</code> /{' '}
                          <code>Voto2026!</code>
                        </span>
                        <button
                          type="button"
                          onClick={() => fillDemoVoter('1710000001')}
                          className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
                        >
                          Usar Quito M1
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700">
                          <strong>Votante Quito (Mesa 3 K–Q):</strong> <code>1710000010</code> /{' '}
                          <code>Voto2026!</code>
                        </span>
                        <button
                          type="button"
                          onClick={() => fillDemoVoter('1710000010')}
                          className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
                        >
                          Usar Quito M3
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-700">
                          <strong>Votante El Valle (Mesa 1 A–C):</strong> <code>1720000001</code> /{' '}
                          <code>Voto2026!</code>
                        </span>
                        <button
                          type="button"
                          onClick={() => fillDemoVoter('1720000001')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                        >
                          Usar Valle M1
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rules & Security Guarantees */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Reglas Clave del Proceso Electoral</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-100 font-bold text-blue-700">
                  1
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    1 Presidente y 8 Directores (Voto Cruzado)
                  </p>
                  <p>
                    Puede elegir al Presidente de una lista y combinar sus 8 Directores libremente
                    entre distintas listas, o marcar Voto en Blanco / Voto Nulo por dignidad.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 font-bold text-emerald-700">
                  2
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    Voto Secreto y Transacción Única (ACID)
                  </p>
                  <p>
                    Al confirmar su papeleta, el sistema registra el voto en la urna anónima y
                    marca su participación en una sola transacción atómica, sin guardar vínculo
                    alguno entre su cédula y su elección.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 font-bold text-amber-700">
                  3
                </div>
                <div>
                  <p className="font-semibold text-slate-900">
                    2 Sedes, 8 Mesas Alfabéticas y Consolidado Total
                  </p>
                  <p>
                    Sede Quito y Sede El Valle operan con 4 mesas cada una (A–C, D–J, K–Q, R–Z). Al
                    cierre se consolidan las 8 mesas para proclamar al Presidente y los 8 escaños de
                    Directores.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-100 font-bold text-purple-700">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Control de Horario y Participación</p>
                  <p>
                    La presentación de candidatos y la cabina de votación funcionan exclusivamente
                    dentro del horario abierto. Cada estudiante vota una sola vez.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
