import React, { useState } from 'react';
import { ArrowUpRight, ArrowRight, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../api/client.js';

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

  // Interactive quick mesa lookup right inside the Home obsidian stage
  const [quickSede, setQuickSede] = useState('QUITO');
  const [quickApellido, setQuickApellido] = useState('');
  const [quickMesa, setQuickMesa] = useState(null);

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

  const handleQuickLookup = async (e) => {
    e.preventDefault();
    if (!quickApellido.trim()) return;
    try {
      const res = await apiRequest(
        `/sedes-mesas/consultar?sedeCodigo=${encodeURIComponent(quickSede)}&apellido=${encodeURIComponent(quickApellido)}`
      );
      setQuickMesa(res);
    } catch {
      setQuickMesa(null);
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
    });
  };

  return (
    <div className="space-y-10">
      {/* Sculptural Display Statement (PDA / Details.so craft) */}
      <section className="grid gap-8 pt-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#71717A]">
            <span>UCE · PERIODO 2026–2027</span>
            <span>/</span>
            <span>QUITO &amp; EL VALLE</span>
          </div>

          <h1 className="font-display text-5xl font-semibold leading-[0.95] text-[#0A0A0A] sm:text-6xl lg:text-[72px]">
            Voto secreto.
            <br />
            <span className="text-[#71717A]">Escrutinio abierto.</span>
          </h1>
        </div>

        <div className="space-y-5 lg:col-span-4 lg:pb-1">
          <p className="text-[15px] leading-relaxed text-[#52525B]">
            {proceso?.nombre || 'Elecciones Generales de Representantes Estudiantiles'}. Elige{' '}
            <strong className="font-semibold text-[#0A0A0A]">1 Presidente</strong> y{' '}
            <strong className="font-semibold text-[#0A0A0A]">8 Directores</strong> combinando
            listas, en ocho mesas alfabéticas.
          </p>

          {/* Signature details.so / Delta Cafés paired pill + circular arrow CTA */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('candidatos')}
              className="rounded-full bg-[#0A0A0A] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#27272A]"
            >
              Ver candidaturas
            </button>
            <button
              type="button"
              onClick={() => onNavigate('candidatos')}
              aria-label="Ir a candidaturas"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F4F4F5] text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#D9F99D]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sedes')}
              className="rounded-full bg-[#F4F4F5] px-4 py-2.5 text-[13.5px] font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
            >
              8 Mesas
            </button>
          </div>
        </div>
      </section>

      {/* Details.so-inspired 2-Column Gallery Frame Workspace */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* LEFT GALLERY FRAME: Stark Obsidian Live Stage (Emblematica-inspired) */}
        <div className="flex flex-col rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5 lg:col-span-7">
          {/* Corner micro-pills like details.so */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] font-medium uppercase tracking-wider text-[#0A0A0A]">
                URNA DIGITAL
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                TRANSACCIÓN ACID
              </span>
            </div>
            <span className="font-mono-tech text-[11px] text-[#71717A]">
              {formatDate(proceso?.fecha_inicio)} — {formatDate(proceso?.fecha_fin)}
            </span>
          </div>

          {/* Inset Obsidian Stage */}
          <div className="flex flex-1 flex-col justify-between rounded-[18px] bg-[#0A0A0A] p-6 text-white sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#A1A1AA]">
                RESUMEN DEL PROCESO
              </span>
              <span className="rounded-full bg-[#D9F99D] px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#0A0A0A]">
                {proceso?.estado === 'ABIERTO' && proceso?.horario_abierto
                  ? 'VOTACIÓN EN CURSO'
                  : proceso?.estado || 'ACTIVO'}
              </span>
            </div>

            {/* Oversized sculptural numbers */}
            <div className="my-8 grid grid-cols-2 gap-y-6 border-y border-[#27272A] py-7 sm:grid-cols-4">
              {[
                { val: String(stats?.total_sedes ?? 2).padStart(2, '0'), lbl: 'Sedes' },
                { val: String(stats?.total_mesas ?? 8).padStart(2, '0'), lbl: 'Mesas A–Z' },
                { val: String(stats?.total_listas ?? 4).padStart(2, '0'), lbl: 'Listas' },
                { val: String(stats?.total_papeletas ?? 0).padStart(2, '0'), lbl: 'Papeletas' },
              ].map((m, i) => (
                <div
                  key={m.lbl}
                  className={i > 0 ? 'sm:border-l sm:border-[#27272A] sm:pl-5' : ''}
                >
                  <p className="font-display text-4xl font-semibold leading-none text-white sm:text-5xl">
                    {m.val}
                  </p>
                  <p className="font-mono-tech mt-2 text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    {m.lbl}
                  </p>
                </div>
              ))}
            </div>

            {/* Live Mesa Finder inside the obsidian stage */}
            <div className="space-y-3">
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[#A1A1AA]">
                VERIFICA TU MESA AL INSTANTE
              </p>
              <form
                onSubmit={handleQuickLookup}
                className="flex flex-wrap items-center gap-2 rounded-full bg-[#18181B] p-1.5"
              >
                <div className="inline-flex rounded-full bg-[#0A0A0A] p-0.5 text-xs">
                  {[
                    { code: 'QUITO', label: 'Quito' },
                    { code: 'EL_VALLE', label: 'El Valle' },
                  ].map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => setQuickSede(s.code)}
                      className={`rounded-full px-3 py-1.5 font-medium ${
                        quickSede === s.code
                          ? 'bg-white text-[#0A0A0A]'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="relative min-w-[160px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
                  <input
                    type="text"
                    value={quickApellido}
                    onChange={(e) => setQuickApellido(e.target.value)}
                    placeholder="Tu apellido (ej. Manangón)"
                    className="w-full bg-transparent py-1.5 pl-8 pr-3 text-sm text-white placeholder:text-[#71717A] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Buscar mesa"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {quickMesa && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[#18181B] px-4 py-2.5 text-xs">
                  <span className="text-white">
                    <strong>{quickMesa.sede.nombre}</strong> · {quickMesa.mesa.nombre} (Apellidos{' '}
                    <span className="font-mono-tech text-[#D9F99D]">{quickMesa.mesa.rango}</span>)
                  </span>
                  <span className="font-mono-tech text-[10px] uppercase text-[#D9F99D]">
                    {quickMesa.mesa.estado}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom 4 crisp guarantee pills */}
            <div className="mt-7 flex flex-wrap gap-2">
              {[
                '1 Presidente + 8 Directores',
                'Voto cruzado',
                'Urna sin identidad',
                '1 Votante = 1 Voto',
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[#27272A] px-3 py-1 text-[11.5px] text-[#D4D4D8]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT GALLERY FRAME: Inset Pure-White Access Portal */}
        <div className="flex flex-col rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5 lg:col-span-5">
          <div className="mb-3.5 flex items-center justify-between px-1">
            <span className="rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] font-medium uppercase tracking-wider text-[#0A0A0A]">
              ACCESO ELECTORAL
            </span>
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
              PADRÓN ({stats?.total_habilitados ?? 32})
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-between rounded-[18px] bg-white p-6 sm:p-7">
            {user ? (
              <div className="space-y-6">
                <div>
                  <span className="inline-block rounded-full bg-[#0A0A0A] px-2.5 py-1 font-mono-tech text-[10px] font-medium text-[#D9F99D]">
                    SESIÓN ACTIVA
                  </span>
                  <h2 className="font-display mt-3 text-2xl font-semibold text-[#0A0A0A]">
                    {user.role === 'VOTANTE'
                      ? `${user.nombres} ${user.apellidos}`
                      : user.nombre_completo}
                  </h2>
                  <p className="font-mono-tech mt-1 text-xs text-[#71717A]">
                    {user.role === 'VOTANTE' ? `C.I. ${user.cedula}` : `ROL: ${user.role}`}
                  </p>
                </div>

                {user.role === 'VOTANTE' && (
                  <div className="space-y-2 rounded-[14px] bg-[#F4F4F5] p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#71717A]">Sede</span>
                      <span className="font-semibold text-[#0A0A0A]">{user.sede_nombre}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#71717A]">Mesa</span>
                      <span className="font-mono-tech font-semibold text-[#0A0A0A]">
                        {user.mesa_nombre} ({user.rango_mesa})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#71717A]">Estado</span>
                      <span className="font-mono-tech font-semibold text-[#0A0A0A]">
                        {user.ha_votado ? 'YA VOTÓ' : 'HABILITADO'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate(user.role === 'VOTANTE' ? 'votar' : 'admin')}
                    className="flex w-full items-center justify-between rounded-full bg-[#0A0A0A] py-3 pl-5 pr-3 text-sm font-medium text-white hover:bg-[#27272A]"
                  >
                    <span>
                      {user.role === 'VOTANTE'
                        ? user.ha_votado
                          ? 'Ver mi comprobante'
                          : 'Entrar a la cabina'
                        : 'Abrir panel del tribunal'}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('resultados')}
                    className="w-full rounded-full bg-[#F4F4F5] py-2.5 text-sm font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
                  >
                    Ir al escrutinio
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* Floating capsule mode switch */}
                <div className="mb-6 grid grid-cols-2 rounded-full bg-[#F4F4F5] p-1 text-[13px] font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('votante');
                      setError('');
                    }}
                    className={`rounded-full py-2 ${
                      mode === 'votante'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:text-[#0A0A0A]'
                    }`}
                  >
                    Votante
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('admin');
                      setError('');
                    }}
                    className={`rounded-full py-2 ${
                      mode === 'admin'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'text-[#52525B] hover:text-[#0A0A0A]'
                    }`}
                  >
                    Tribunal
                  </button>
                </div>

                {error && (
                  <div className="mb-4 rounded-[12px] bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
                    {error}
                  </div>
                )}

                {mode === 'votante' ? (
                  <form onSubmit={handleVoterSubmit} className="space-y-3.5">
                    <div>
                      <label className="mb-1.5 block font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                        Cédula de identidad
                      </label>
                      <input
                        type="text"
                        required
                        value={cedula}
                        onChange={(e) => setCedula(e.target.value)}
                        placeholder="1710000001"
                        className="font-mono-tech w-full rounded-[12px] bg-[#F4F4F5] px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                        Clave electoral
                      </label>
                      <input
                        type="password"
                        required
                        value={clave}
                        onChange={(e) => setClave(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[12px] bg-[#F4F4F5] px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full items-center justify-between rounded-full bg-[#0A0A0A] py-2.5 pl-5 pr-2.5 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
                    >
                      <span>{submitting ? 'Verificando padrón…' : 'Ingresar a votar'}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminSubmit} className="space-y-3.5">
                    <div>
                      <label className="mb-1.5 block font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                        Usuario administrativo
                      </label>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="admin"
                        className="font-mono-tech w-full rounded-[12px] bg-[#F4F4F5] px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                        Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-[12px] bg-[#F4F4F5] px-4 py-3 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full items-center justify-between rounded-full bg-[#0A0A0A] py-2.5 pl-5 pr-2.5 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
                    >
                      <span>{submitting ? 'Validando acceso…' : 'Entrar al tribunal'}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </form>
                )}

                {/* Compact demo credentials drawer */}
                <div className="mt-6 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowDemo((v) => !v)}
                    className="flex w-full items-center justify-between rounded-full bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#52525B] hover:text-[#0A0A0A]"
                  >
                    <span>Cuentas de demostración</span>
                    {showDemo ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {showDemo && (
                    <div className="mt-2.5 space-y-1.5">
                      {[
                        {
                          label: 'Admin Tribunal',
                          cred: 'admin · Admin2026!',
                          action: () => fillDemoAdmin('admin', 'Admin2026!'),
                        },
                        {
                          label: 'Quito M1 (A–C)',
                          cred: '1710000001 · Voto2026!',
                          action: () => fillDemoVoter('1710000001'),
                        },
                        {
                          label: 'Quito M3 (K–Q)',
                          cred: '1710000010 · Voto2026!',
                          action: () => fillDemoVoter('1710000010'),
                        },
                        {
                          label: 'El Valle M1 (A–C)',
                          cred: '1720000001 · Voto2026!',
                          action: () => fillDemoVoter('1720000001'),
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between rounded-[12px] bg-[#F4F4F5] px-3.5 py-2 text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#0A0A0A]">{row.label}</p>
                            <p className="font-mono-tech text-[11px] text-[#71717A]">{row.cred}</p>
                          </div>
                          <button
                            type="button"
                            onClick={row.action}
                            className="rounded-full bg-[#0A0A0A] px-3 py-1 font-mono-tech text-[10px] text-white hover:bg-[#27272A]"
                          >
                            Usar
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom 4-Column Architectural Strip (PDA editorial grid style) */}
      <section className="grid gap-6 border-t border-[#E4E4E7] pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            idx: '01',
            title: 'Voto cruzado libre',
            desc: 'Combina 1 Presidente y 8 Directores entre todas las listas participantes o marca Blanco / Nulo.',
          },
          {
            idx: '02',
            title: 'Secreto por arquitectura',
            desc: 'La tabla de votos no guarda cédula, nombre ni comprobante. Imposible vincular identidad con elección.',
          },
          {
            idx: '03',
            title: 'Quito + El Valle en 8 mesas',
            desc: 'Cuatro mesas alfabéticas por sede (A–C, D–J, K–Q, R–Z) unificadas en un solo escrutinio consolidado.',
          },
          {
            idx: '04',
            title: 'Transacción única ACID',
            desc: 'El voto en urna y la marca de participación se confirman atómicamente, bloqueando envíos duplicados.',
          },
        ].map((item) => (
          <div key={item.idx} className="space-y-2">
            <span className="font-mono-tech text-[11px] font-medium text-[#71717A]">{item.idx}</span>
            <h3 className="font-display text-lg font-semibold text-[#0A0A0A]">{item.title}</h3>
            <p className="text-[13.5px] leading-relaxed text-[#52525B]">{item.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
