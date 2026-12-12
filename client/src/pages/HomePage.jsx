import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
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
  const [showDemo, setShowDemo] = useState(false);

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

  const formatDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-EC', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-12">
      {/* Editorial Swiss Masthead (paper surface, hairline dividers, zero dark gradient box) */}
      <section className="border-b border-[#E2E2DB] pb-10 pt-2">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3 font-mono-tabular text-[11px] uppercase tracking-[0.12em] text-[#57564F]">
              <span>Universidad Central del Ecuador</span>
              <span className="text-[#C8C7BE]">/</span>
              <span>Tribunal Electoral Estudiantil</span>
            </div>

            <h1 className="font-serif-editorial text-4xl leading-[1.06] text-[#141413] sm:text-[54px]">
              {proceso?.nombre || 'Elecciones Generales de Representantes Estudiantiles'}
            </h1>

            <p className="max-w-2xl text-[15px] leading-relaxed text-[#57564F]">
              Elección directa de <strong className="font-medium text-[#141413]">1 Presidente</strong>{' '}
              y <strong className="font-medium text-[#141413]">8 Directores</strong> con voto
              cruzado entre listas, organizada en ocho mesas alfabéticas entre Quito y El Valle.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('candidatos')}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#141413] px-4 py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
            >
              Ver candidaturas
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sedes')}
              className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#D4D3CA] bg-white px-4 py-2.5 text-[13px] font-medium text-[#141413] hover:border-[#141413]"
            >
              Consultar mesa
            </button>
          </div>
        </div>

        {/* Hairline Ledger Strip (Swiss precision tabular metrics) */}
        <div className="mt-9 grid grid-cols-2 border-y border-[#E2E2DB] bg-white sm:grid-cols-5">
          {[
            {
              label: 'Sedes',
              value: String(stats?.total_sedes ?? 2).padStart(2, '0'),
              sub: 'Quito · El Valle',
            },
            {
              label: 'Mesas Activas',
              value: String(stats?.total_mesas ?? 8).padStart(2, '0'),
              sub: '4 por sede (A–Z)',
            },
            {
              label: 'Listas',
              value: String(stats?.total_listas ?? 4).padStart(2, '0'),
              sub: `${stats?.total_candidatos ?? 36} postulantes`,
            },
            {
              label: 'Padrón',
              value: String(stats?.total_habilitados ?? 0).padStart(2, '0'),
              sub: `${stats?.total_votaron_padron ?? 0} registraron voto`,
            },
            {
              label: 'Urna Digital',
              value: String(stats?.total_papeletas ?? 0).padStart(2, '0'),
              sub: 'Papeletas anónimas',
            },
          ].map((item, idx) => (
            <div
              key={item.label}
              className={`px-4 py-4 ${
                idx > 0 ? 'border-t border-[#E2E2DB] sm:border-l sm:border-t-0' : ''
              }`}
            >
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                {item.label}
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-medium tracking-tight text-[#141413]">
                {item.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B6A62]">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Split Workspace: Left Access Ledger (5 cols) + Right Civic Index (7 cols) */}
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
        {/* Access Ledger */}
        <div className="lg:col-span-5">
          <div className="rounded-[6px] border border-[#E2E2DB] bg-white p-6 sm:p-7">
            {user ? (
              <div className="space-y-6">
                <div className="border-b border-[#E2E2DB] pb-4">
                  <p className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#15803D]">
                    Sesión verificada
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-[#141413]">
                    {user.role === 'VOTANTE'
                      ? `${user.nombres} ${user.apellidos}`
                      : user.nombre_completo}
                  </h2>
                  <p className="font-mono-tabular mt-0.5 text-xs text-[#6B6A62]">
                    {user.role === 'VOTANTE' ? `C.I. ${user.cedula}` : `ROL: ${user.role}`}
                  </p>
                </div>

                {user.role === 'VOTANTE' && (
                  <dl className="divide-y divide-[#EFEFE9] text-[13px]">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B6A62]">Sede electoral</dt>
                      <dd className="font-medium text-[#141413]">{user.sede_nombre}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B6A62]">Mesa asignada</dt>
                      <dd className="font-mono-tabular font-medium text-[#141413]">
                        {user.mesa_nombre} ({user.rango_mesa})
                      </dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-[#6B6A62]">Participación</dt>
                      <dd
                        className={`font-mono-tabular text-xs font-medium ${
                          user.ha_votado ? 'text-[#15803D]' : 'text-[#141413]'
                        }`}
                      >
                        {user.ha_votado ? 'EMITIDO' : 'PENDIENTE'}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="flex flex-col gap-2.5">
                  {user.role === 'VOTANTE' ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('votar')}
                      className="w-full rounded-[5px] bg-[#141413] py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
                    >
                      {user.ha_votado ? 'Ver comprobante de participación' : 'Ingresar a la cabina de votación'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('admin')}
                      className="w-full rounded-[5px] bg-[#141413] py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
                    >
                      Abrir panel administrativo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('resultados')}
                    className="w-full rounded-[5px] border border-[#D4D3CA] bg-white py-2.5 text-[13px] font-medium text-[#141413] hover:border-[#141413]"
                  >
                    Ver escrutinio consolidado
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-6 flex border-b border-[#E2E2DB]">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('votante');
                      setError('');
                    }}
                    className={`relative pb-3 pr-5 text-[13px] font-medium ${
                      mode === 'votante' ? 'text-[#141413]' : 'text-[#66655D] hover:text-[#141413]'
                    }`}
                  >
                    Acceso votante
                    {mode === 'votante' && (
                      <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#141413]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('admin');
                      setError('');
                    }}
                    className={`relative pb-3 px-4 text-[13px] font-medium ${
                      mode === 'admin' ? 'text-[#141413]' : 'text-[#66655D] hover:text-[#141413]'
                    }`}
                  >
                    Administración
                    {mode === 'admin' && (
                      <span className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#141413]" />
                    )}
                  </button>
                </div>

                {error && (
                  <div className="mb-4 border-l-2 border-[#9B1C1C] bg-[#FDF2F2] px-3.5 py-2.5 text-xs text-[#9B1C1C]">
                    {error}
                  </div>
                )}

                {mode === 'votante' ? (
                  <form onSubmit={handleVoterSubmit} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#57564F]">
                        Número de cédula
                      </label>
                      <input
                        type="text"
                        required
                        value={cedula}
                        onChange={(e) => setCedula(e.target.value)}
                        placeholder="1710000001"
                        className="font-mono-tabular w-full rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] px-3 py-2.5 text-sm text-[#141413] placeholder:text-[#78776E] focus:border-[#141413] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#57564F]">
                        Clave electoral
                      </label>
                      <input
                        type="password"
                        required
                        value={clave}
                        onChange={(e) => setClave(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] px-3 py-2.5 text-sm text-[#141413] placeholder:text-[#78776E] focus:border-[#141413] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-1 w-full rounded-[5px] bg-[#141413] py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27] disabled:opacity-50"
                    >
                      {submitting ? 'Verificando padrón…' : 'Verificar identidad y votar'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminSubmit} className="space-y-4">
                    <div>
                      <label className="mb-1.5 block font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#57564F]">
                        Usuario
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="admin"
                        className="font-mono-tabular w-full rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] px-3 py-2.5 text-sm text-[#141413] placeholder:text-[#78776E] focus:border-[#141413] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono-tabular text-[11px] uppercase tracking-[0.06em] text-[#57564F]">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] px-3 py-2.5 text-sm text-[#141413] placeholder:text-[#78776E] focus:border-[#141413] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-1 w-full rounded-[5px] bg-[#141413] py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27] disabled:opacity-50"
                    >
                      {submitting ? 'Validando acceso…' : 'Ingresar a administración'}
                    </button>
                  </form>
                )}

                {/* Discreet demo access table */}
                <div className="mt-6 border-t border-[#EFEFE9] pt-4">
                  <button
                    type="button"
                    onClick={() => setShowDemo((v) => !v)}
                    className="flex w-full items-center justify-between text-xs text-[#6B6A62] hover:text-[#141413]"
                  >
                    <span className="font-mono-tabular text-[11px] uppercase tracking-[0.06em]">
                      Accesos de demostración
                    </span>
                    {showDemo ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {showDemo && (
                    <div className="mt-3 divide-y divide-[#EFEFE9] border border-[#E2E2DB] bg-[#FAFAF8] text-xs">
                      {[
                        {
                          label: 'Administrador',
                          cred: 'admin / Admin2026!',
                          action: () => fillDemoAdmin('admin', 'Admin2026!'),
                        },
                        {
                          label: 'Votante Quito M1 (A–C)',
                          cred: '1710000001 / Voto2026!',
                          action: () => fillDemoVoter('1710000001'),
                        },
                        {
                          label: 'Votante Quito M3 (K–Q)',
                          cred: '1710000010 / Voto2026!',
                          action: () => fillDemoVoter('1710000010'),
                        },
                        {
                          label: 'Votante El Valle M1 (A–C)',
                          cred: '1720000001 / Voto2026!',
                          action: () => fillDemoVoter('1720000001'),
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <div>
                            <p className="font-medium text-[#141413]">{row.label}</p>
                            <p className="font-mono-tabular text-[11px] text-[#6B6A62]">
                              {row.cred}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={row.action}
                            className="rounded-[4px] border border-[#D4D3CA] bg-white px-2 py-1 font-mono-tabular text-[10px] uppercase tracking-wider text-[#141413] hover:border-[#141413]"
                          >
                            Cargar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {proceso && (
            <div className="mt-4 grid grid-cols-2 divide-x divide-[#E2E2DB] border border-[#E2E2DB] bg-white">
              <div className="p-4">
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                  Apertura
                </p>
                <p className="font-mono-tabular mt-1 text-xs font-medium text-[#141413]">
                  {formatDate(proceso.fecha_inicio)}
                </p>
              </div>
              <div className="p-4">
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                  Cierre
                </p>
                <p className="font-mono-tabular mt-1 text-xs font-medium text-[#141413]">
                  {formatDate(proceso.fecha_fin)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Civic Rules Index (pure Swiss typography + hairlines, zero colorful boxes) */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#141413] pb-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#141413]">
              Normativa y Garantías del Proceso
            </h2>
            <span className="font-mono-tabular text-[11px] text-[#66655D]">ART. 01 — 04</span>
          </div>

          <ol className="divide-y divide-[#E2E2DB]">
            {[
              {
                num: '01',
                title: 'Voto cruzado entre listas',
                body: 'Cada papeleta contempla 1 Presidente y 8 Directores. El votante puede combinar candidatos de distintas listas o emitir voto en blanco o nulo de forma independiente por dignidad.',
              },
              {
                num: '02',
                title: 'Secreto del sufragio por diseño',
                body: 'La urna digital almacena únicamente la mesa y las preferencias, sin cédula, nombre ni comprobante. La marca de participación y el registro del voto se ejecutan en una sola transacción ACID.',
              },
              {
                num: '03',
                title: 'Ocho mesas alfabéticas y consolidado único',
                body: 'Sede Quito y Sede El Valle operan con cuatro mesas cada una (A–C, D–J, K–Q y R–Z). Al cierre se unifican los resultados para proclamar al Presidente y los ocho escaños de Directores.',
              },
              {
                num: '04',
                title: 'Ventana horaria y control de unicidad',
                body: 'La presentación de candidaturas y el sufragio solo operan durante el horario vigente. Cada estudiante habilitado en el padrón puede emitir un único voto.',
              },
            ].map((rule) => (
              <li key={rule.num} className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-4">
                <span className="font-mono-tabular text-xs font-medium text-[#66655D] sm:col-span-1">
                  {rule.num}
                </span>
                <div className="sm:col-span-11">
                  <h3 className="text-[15px] font-semibold text-[#141413]">{rule.title}</h3>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-[#57564F]">{rule.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
