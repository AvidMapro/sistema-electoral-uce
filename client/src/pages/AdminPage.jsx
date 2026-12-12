import React, { useEffect, useState, useCallback } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

function toLocalDatetimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPage({ onNavigate }) {
  const { user, refreshProceso } = useAuth();
  const isFullAdmin = user?.role === 'ADMIN';

  const [tab, setTab] = useState('control');
  const [proceso, setProceso] = useState(null);
  const [sedes, setSedes] = useState([]);
  const [listas, setListas] = useState([]);
  const [padron, setPadron] = useState([]);
  const [auditoria, setAuditoria] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const [procForm, setProcForm] = useState({
    nombre: '',
    descripcion: '',
    fecha_inicio: '',
    fecha_fin: '',
    estado: 'ABIERTO',
    cupos_directores: 8,
    permite_voto_parcial_directores: false,
  });

  const [newVoter, setNewVoter] = useState({
    cedula: '',
    nombres: '',
    apellidos: '',
    correo: '',
    sede_id: '',
    clave: 'Voto2026!',
  });

  const [newLista, setNewLista] = useState({
    numero: '',
    nombre: '',
    siglas: '',
    eslogan: '',
    color_hex: '#1e3a8a',
    propuesta1: '',
  });

  const [newCand, setNewCand] = useState({
    lista_id: '',
    dignidad: 'DIRECTOR',
    codigo_referencia: '',
    nombres: '',
    apellidos: '',
    propuesta_clave: '',
  });

  const [rangeEdits, setRangeEdits] = useState({});
  const [searchPadron, setSearchPadron] = useState('');

  const showMsg = (type, text) => setFeedback({ type, text });

  const loadAll = useCallback(async () => {
    try {
      const [procRes, sedesRes, candRes, padronRes] = await Promise.all([
        apiRequest('/proceso/activo'),
        apiRequest('/sedes-mesas'),
        apiRequest('/presentacion/candidatos'),
        apiRequest('/admin/padron'),
      ]);

      setProceso(procRes.proceso);
      setProcForm({
        nombre: procRes.proceso.nombre,
        descripcion: procRes.proceso.descripcion || '',
        fecha_inicio: toLocalDatetimeInput(procRes.proceso.fecha_inicio),
        fecha_fin: toLocalDatetimeInput(procRes.proceso.fecha_fin),
        estado: procRes.proceso.estado,
        cupos_directores: procRes.proceso.cupos_directores,
        permite_voto_parcial_directores: procRes.proceso.permite_voto_parcial_directores,
      });

      const sedesList = sedesRes.sedes || [];
      setSedes(sedesList);
      if (sedesList.length > 0 && !newVoter.sede_id) {
        setNewVoter((prev) => ({ ...prev, sede_id: String(sedesList[0].id) }));
      }

      const initialRanges = {};
      for (const s of sedesList) {
        initialRanges[s.id] = s.mesas.map((m) => ({
          id: m.id,
          numero: m.numero,
          nombre: m.nombre,
          letra_inicio: m.letra_inicio,
          letra_fin: m.letra_fin,
        }));
      }
      setRangeEdits(initialRanges);

      const listasData = candRes.listas || [];
      setListas(listasData);
      if (listasData.length > 0 && !newCand.lista_id) {
        setNewCand((prev) => ({ ...prev, lista_id: String(listasData[0].id) }));
      }

      setPadron(padronRes.votantes || []);

      if (isFullAdmin) {
        const aud = await apiRequest('/admin/auditoria');
        setAuditoria(aud.eventos || []);
      }
    } catch (err) {
      showMsg('error', err.message);
    }
  }, [isFullAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveProceso = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/admin/proceso', {
        method: 'PUT',
        body: {
          ...procForm,
          fecha_inicio: new Date(procForm.fecha_inicio).toISOString(),
          fecha_fin: new Date(procForm.fecha_fin).toISOString(),
          cupos_directores: Number(procForm.cupos_directores),
        },
      });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', 'Configuración electoral guardada.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickState = async (nuevoEstado) => {
    setBusy(true);
    try {
      await apiRequest('/admin/proceso', { method: 'PUT', body: { estado: nuevoEstado } });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', `Estado actualizado a ${nuevoEstado}.`);
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMesa = async (mesa) => {
    const nextState = mesa.estado === 'ABIERTA' ? 'CERRADA' : 'ABIERTA';
    try {
      await apiRequest(`/admin/mesas/${mesa.id}/estado`, {
        method: 'PATCH',
        body: { estado: nextState },
      });
      await loadAll();
      showMsg('ok', `${mesa.nombre} → ${nextState}.`);
    } catch (err) {
      showMsg('error', err.message);
    }
  };

  const handleRunSimulation = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/admin/simulacion', { method: 'POST' });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg(
        'ok',
        `${res.mensaje} Cuadratura verificada: ${res.cuadratura.cuadra_exacto ? 'OK' : 'REVISAR'}.`
      );
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/admin/reset-demo', { method: 'POST' });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', res.mensaje);
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRanges = async (sedeId) => {
    setBusy(true);
    try {
      await apiRequest(`/admin/sedes/${sedeId}/mesas`, {
        method: 'PUT',
        body: { mesas: rangeEdits[sedeId] },
      });
      await loadAll();
      showMsg('ok', 'Rangos validados y padrón reasignado sin solapamientos.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddVoter = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest('/admin/padron', {
        method: 'POST',
        body: { ...newVoter, sede_id: Number(newVoter.sede_id) },
      });
      setNewVoter((prev) => ({ ...prev, cedula: '', nombres: '', apellidos: '', correo: '' }));
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', `Registrado → ${res.votante.mesa_nombre} (${res.votante.rango_mesa}).`);
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleHabilitado = async (v) => {
    try {
      await apiRequest(`/admin/padron/${v.id}/habilitado`, {
        method: 'PATCH',
        body: { habilitado: !v.habilitado },
      });
      await loadAll();
      showMsg('ok', `C.I. ${v.cedula}: ${!v.habilitado ? 'HABILITADO' : 'INHABILITADO'}.`);
    } catch (err) {
      showMsg('error', err.message);
    }
  };

  const handleCreateLista = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/admin/listas', {
        method: 'POST',
        body: {
          numero: Number(newLista.numero),
          nombre: newLista.nombre,
          siglas: newLista.siglas,
          eslogan: newLista.eslogan,
          color_hex: newLista.color_hex,
          propuestas: newLista.propuesta1 ? [newLista.propuesta1] : [],
        },
      });
      setNewLista({
        numero: '',
        nombre: '',
        siglas: '',
        eslogan: '',
        color_hex: '#1e3a8a',
        propuesta1: '',
      });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', 'Lista registrada correctamente.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCandidato = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/admin/candidatos', {
        method: 'POST',
        body: { ...newCand, lista_id: Number(newCand.lista_id) },
      });
      setNewCand((prev) => ({
        ...prev,
        codigo_referencia: '',
        nombres: '',
        apellidos: '',
        propuesta_clave: '',
      }));
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', 'Candidato registrado correctamente.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const padronFiltrado = padron.filter((v) => {
    const q = searchPadron.trim().toLowerCase();
    if (!q) return true;
    return (
      v.cedula.toLowerCase().includes(q) ||
      v.nombres.toLowerCase().includes(q) ||
      v.apellidos.toLowerCase().includes(q) ||
      v.sede_nombre.toLowerCase().includes(q)
    );
  });

  const inputCls =
    'w-full rounded-[12px] bg-[#F4F4F5] px-3.5 py-2.5 text-sm text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
            CONSOLA DEL TRIBUNAL ELECTORAL
          </p>
          <h1 className="font-display mt-1.5 text-4xl font-semibold leading-[0.98] text-[#0A0A0A] sm:text-5xl">
            Administración.
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('resultados')}
          className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#27272A]"
        >
          Ver escrutinio
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {feedback.text && (
        <div
          className={`rounded-[14px] px-4 py-3 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-[#0A0A0A] text-[#D9F99D]'
              : 'bg-[#FEE2E2] text-[#991B1B]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Pill Navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#F4F4F5] p-1 text-xs font-medium">
        {[
          { id: 'control', label: 'Jornada y Simulación' },
          { id: 'listas', label: 'Listas y Candidatos' },
          { id: 'sedes', label: 'Sedes y 8 Mesas' },
          { id: 'padron', label: `Padrón (${padron.length})` },
          ...(isFullAdmin ? [{ id: 'auditoria', label: 'Auditoría' }] : []),
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 ${
              tab === t.id ? 'bg-[#0A0A0A] text-white' : 'text-[#52525B] hover:text-[#0A0A0A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CONTROL */}
      {tab === 'control' && proceso && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
              <form
                onSubmit={handleSaveProceso}
                className="space-y-4 rounded-[18px] bg-white p-6"
              >
                <h2 className="font-display text-xl font-semibold text-[#0A0A0A]">
                  Parámetros de la elección
                </h2>
                <div>
                  <label className="mb-1 block font-mono-tech text-[10px] uppercase text-[#71717A]">
                    Nombre
                  </label>
                  <input
                    type="text"
                    disabled={!isFullAdmin}
                    value={procForm.nombre}
                    onChange={(e) => setProcForm({ ...procForm, nombre: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono-tech text-[10px] uppercase text-[#71717A]">
                      Apertura
                    </label>
                    <input
                      type="datetime-local"
                      disabled={!isFullAdmin}
                      value={procForm.fecha_inicio}
                      onChange={(e) => setProcForm({ ...procForm, fecha_inicio: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono-tech text-[10px] uppercase text-[#71717A]">
                      Cierre
                    </label>
                    <input
                      type="datetime-local"
                      disabled={!isFullAdmin}
                      value={procForm.fecha_fin}
                      onChange={(e) => setProcForm({ ...procForm, fecha_fin: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono-tech text-[10px] uppercase text-[#71717A]">
                      Estado
                    </label>
                    <select
                      disabled={!isFullAdmin}
                      value={procForm.estado}
                      onChange={(e) => setProcForm({ ...procForm, estado: e.target.value })}
                      className={inputCls}
                    >
                      <option value="CONFIGURACION">CONFIGURACION</option>
                      <option value="ABIERTO">ABIERTO</option>
                      <option value="CERRADO">CERRADO</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono-tech text-[10px] uppercase text-[#71717A]">
                      Cupos Directores
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      disabled={!isFullAdmin}
                      value={procForm.cupos_directores}
                      onChange={(e) =>
                        setProcForm({ ...procForm, cupos_directores: Number(e.target.value) })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
                {isFullAdmin && (
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[#0A0A0A] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#27272A]"
                  >
                    Guardar cambios
                  </button>
                )}
              </form>
            </div>

            <div className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
              <div className="rounded-[18px] bg-white p-6">
                <h2 className="font-display text-xl font-semibold text-[#0A0A0A]">
                  Control de las 8 mesas
                </h2>
                <div className="mt-4 divide-y divide-[#F4F4F5]">
                  {sedes.flatMap((s) =>
                    s.mesas.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between py-3 text-sm"
                      >
                        <div>
                          <span className="font-medium text-[#0A0A0A]">
                            {s.nombre} · {m.nombre}
                          </span>
                          <span className="font-mono-tech ml-2 text-xs text-[#71717A]">
                            ({m.rango}) · {m.total_papeletas} papeletas
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleMesa(m)}
                          className={`rounded-full px-3 py-1 font-mono-tech text-[10px] font-semibold ${
                            m.estado === 'ABIERTA'
                              ? 'bg-[#0A0A0A] text-[#D9F99D]'
                              : 'bg-[#F4F4F5] text-[#71717A]'
                          }`}
                        >
                          {m.estado}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {isFullAdmin && (
              <div className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
                <div className="space-y-6 rounded-[18px] bg-[#0A0A0A] p-6 text-white">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                      ACCIONES RÁPIDAS
                    </p>
                    <h2 className="font-display mt-1 text-2xl font-semibold">Control de Jornada</h2>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickState('ABIERTO')}
                        className="rounded-full bg-[#D9F99D] py-2.5 text-xs font-semibold text-[#0A0A0A] hover:bg-white"
                      >
                        Abrir votación
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickState('CERRADO')}
                        className="rounded-full bg-[#27272A] py-2.5 text-xs font-semibold text-white hover:bg-[#DC2626]"
                      >
                        Cerrar y publicar
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-[#27272A] pt-6 space-y-3">
                    <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#D9F99D]">
                      SIMULACIÓN T23
                    </p>
                    <h3 className="font-display text-xl font-semibold">
                      Simular las 8 mesas (160 votos)
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A1A1AA]">
                      Genera 20 papeletas reproducibles por mesa en Quito y El Valle (voto cruzado,
                      blancos y nulos) con verificación de cuadratura exacta.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRunSimulation}
                      className="w-full rounded-full bg-white py-2.5 text-xs font-semibold text-[#0A0A0A] hover:bg-[#D9F99D]"
                    >
                      Ejecutar simulación 8 mesas
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResetDemo}
                      className="w-full rounded-full border border-[#27272A] py-2.5 text-xs font-medium text-[#D4D4D8] hover:border-white hover:text-white"
                    >
                      Reiniciar entorno demo
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LISTAS */}
      {tab === 'listas' && (
        <div className="space-y-6">
          {isFullAdmin && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-[24px] bg-[#F4F4F5] p-4">
                <form
                  onSubmit={handleCreateLista}
                  className="space-y-3 rounded-[18px] bg-white p-6"
                >
                  <h2 className="font-display text-xl font-semibold">Nueva Lista</h2>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="N.º"
                      value={newLista.numero}
                      onChange={(e) => setNewLista({ ...newLista, numero: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Siglas"
                      value={newLista.siglas}
                      onChange={(e) => setNewLista({ ...newLista, siglas: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="color"
                      value={newLista.color_hex}
                      onChange={(e) => setNewLista({ ...newLista, color_hex: e.target.value })}
                      className="h-10 w-full rounded-[12px] bg-[#F4F4F5] p-1"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Nombre de la lista"
                    value={newLista.nombre}
                    onChange={(e) => setNewLista({ ...newLista, nombre: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="Eslogan"
                    value={newLista.eslogan}
                    onChange={(e) => setNewLista({ ...newLista, eslogan: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="Propuesta principal"
                    value={newLista.propuesta1}
                    onChange={(e) => setNewLista({ ...newLista, propuesta1: e.target.value })}
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[#0A0A0A] px-5 py-2 text-xs font-medium text-white"
                  >
                    Guardar lista
                  </button>
                </form>
              </div>

              <div className="rounded-[24px] bg-[#F4F4F5] p-4">
                <form
                  onSubmit={handleCreateCandidato}
                  className="space-y-3 rounded-[18px] bg-white p-6"
                >
                  <h2 className="font-display text-xl font-semibold">Nuevo Candidato</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newCand.lista_id}
                      onChange={(e) => setNewCand({ ...newCand, lista_id: e.target.value })}
                      className={inputCls}
                    >
                      {listas.map((l) => (
                        <option key={l.id} value={l.id}>
                          Lista {l.numero} — {l.siglas}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newCand.dignidad}
                      onChange={(e) => setNewCand({ ...newCand, dignidad: e.target.value })}
                      className={inputCls}
                    >
                      <option value="PRESIDENTE">PRESIDENTE</option>
                      <option value="DIRECTOR">DIRECTOR</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Nombres"
                      value={newCand.nombres}
                      onChange={(e) => setNewCand({ ...newCand, nombres: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Apellidos"
                      value={newCand.apellidos}
                      onChange={(e) => setNewCand({ ...newCand, apellidos: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Código"
                      value={newCand.codigo_referencia}
                      onChange={(e) => setNewCand({ ...newCand, codigo_referencia: e.target.value })}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="Propuesta clave"
                      value={newCand.propuesta_clave}
                      onChange={(e) => setNewCand({ ...newCand, propuesta_clave: e.target.value })}
                      className={`col-span-2 ${inputCls}`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[#0A0A0A] px-5 py-2 text-xs font-medium text-white"
                  >
                    Agregar candidato
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {listas.map((l) => (
              <div key={l.id} className="rounded-[20px] bg-[#F4F4F5] p-5">
                <div className="flex items-center justify-between font-mono-tech text-xs">
                  <span className="font-semibold text-[#0A0A0A]">
                    LISTA 0{l.numero} · {l.siglas}
                  </span>
                  <span className="text-[#71717A]">
                    {l.presidente ? '1 Pres.' : '0 Pres.'} · {l.directores.length}/8 Dir.
                  </span>
                </div>
                <p className="font-display mt-1.5 text-lg font-semibold text-[#0A0A0A]">
                  {l.nombre}
                </p>
                {l.presidente && (
                  <p className="mt-1 text-xs text-[#52525B]">
                    Presidente: {l.presidente.nombres} {l.presidente.apellidos}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SEDES */}
      {tab === 'sedes' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {sedes.map((sede) => (
            <div key={sede.id} className="rounded-[24px] bg-[#F4F4F5] p-4">
              <div className="space-y-4 rounded-[18px] bg-white p-6">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#0A0A0A]">
                    {sede.nombre}
                  </h2>
                  <p className="text-xs text-[#71717A]">Rangos A–Z continuos sin solapamiento.</p>
                </div>
                <div className="space-y-2">
                  {(rangeEdits[sede.id] || []).map((m, idx) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-[12px] bg-[#F4F4F5] px-4 py-2.5"
                    >
                      <span className="text-sm font-medium text-[#0A0A0A]">{m.nombre}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={1}
                          disabled={!isFullAdmin}
                          value={m.letra_inicio}
                          onChange={(e) => {
                            const next = [...rangeEdits[sede.id]];
                            next[idx] = { ...next[idx], letra_inicio: e.target.value.toUpperCase() };
                            setRangeEdits({ ...rangeEdits, [sede.id]: next });
                          }}
                          className="font-mono-tech w-10 rounded-[8px] bg-white py-1 text-center text-sm font-semibold uppercase"
                        />
                        <span className="text-[#71717A]">—</span>
                        <input
                          type="text"
                          maxLength={1}
                          disabled={!isFullAdmin}
                          value={m.letra_fin}
                          onChange={(e) => {
                            const next = [...rangeEdits[sede.id]];
                            next[idx] = { ...next[idx], letra_fin: e.target.value.toUpperCase() };
                            setRangeEdits({ ...rangeEdits, [sede.id]: next });
                          }}
                          className="font-mono-tech w-10 rounded-[8px] bg-white py-1 text-center text-sm font-semibold uppercase"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {isFullAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSaveRanges(sede.id)}
                    className="rounded-full bg-[#0A0A0A] px-5 py-2 text-xs font-medium text-white"
                  >
                    Validar y guardar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: PADRÓN */}
      {tab === 'padron' && (
        <div className="space-y-6">
          {isFullAdmin && (
            <div className="rounded-[24px] bg-[#F4F4F5] p-4">
              <form
                onSubmit={handleAddVoter}
                className="space-y-3 rounded-[18px] bg-white p-6"
              >
                <h2 className="font-display text-xl font-semibold">
                  Registrar estudiante en el padrón
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                  <input
                    type="text"
                    required
                    placeholder="Cédula"
                    value={newVoter.cedula}
                    onChange={(e) => setNewVoter({ ...newVoter, cedula: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Nombres"
                    value={newVoter.nombres}
                    onChange={(e) => setNewVoter({ ...newVoter, nombres: e.target.value })}
                    className={inputCls}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Apellidos"
                    value={newVoter.apellidos}
                    onChange={(e) => setNewVoter({ ...newVoter, apellidos: e.target.value })}
                    className={inputCls}
                  />
                  <select
                    value={newVoter.sede_id}
                    onChange={(e) => setNewVoter({ ...newVoter, sede_id: e.target.value })}
                    className={inputCls}
                  >
                    {sedes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Clave"
                    value={newVoter.clave}
                    onChange={(e) => setNewVoter({ ...newVoter, clave: e.target.value })}
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white"
                  >
                    Agregar
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-[24px] bg-[#F4F4F5] p-4">
            <div className="space-y-4 rounded-[18px] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-semibold">Control de participación</h2>
                <input
                  type="text"
                  value={searchPadron}
                  onChange={(e) => setSearchPadron(e.target.value)}
                  placeholder="Filtrar cédula, apellido o sede…"
                  className="w-64 rounded-full bg-[#F4F4F5] px-4 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0A0A0A]"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#F4F4F5] font-mono-tech text-[10px] uppercase text-[#71717A]">
                      <th className="py-2 pr-2 font-medium">Cédula</th>
                      <th className="py-2 px-2 font-medium">Estudiante</th>
                      <th className="py-2 px-2 font-medium">Sede / Mesa</th>
                      <th className="py-2 px-2 font-medium">Participación</th>
                      <th className="py-2 pl-2 text-right font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F4F5]">
                    {padronFiltrado.map((v) => (
                      <tr key={v.id}>
                        <td className="font-mono-tech py-2.5 pr-2 text-xs text-[#52525B]">
                          {v.cedula}
                        </td>
                        <td className="py-2.5 px-2 font-medium text-[#0A0A0A]">
                          {v.apellidos}, {v.nombres}
                        </td>
                        <td className="py-2.5 px-2 text-xs text-[#52525B]">
                          {v.sede_nombre} · {v.mesa_nombre} ({v.rango_mesa})
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-medium ${
                              v.ha_votado
                                ? 'bg-[#0A0A0A] text-[#D9F99D]'
                                : 'bg-[#F4F4F5] text-[#71717A]'
                            }`}
                          >
                            {v.ha_votado ? 'EMITIDO' : 'PENDIENTE'}
                          </span>
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          {isFullAdmin ? (
                            <button
                              type="button"
                              onClick={() => handleToggleHabilitado(v)}
                              className="rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                            >
                              {v.habilitado ? 'Habilitado' : 'Inhabilitado'}
                            </button>
                          ) : (
                            <span className="text-xs text-[#71717A]">
                              {v.habilitado ? 'Habilitado' : 'Inhabilitado'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AUDITORÍA */}
      {tab === 'auditoria' && isFullAdmin && (
        <div className="rounded-[24px] bg-[#F4F4F5] p-4">
          <div className="rounded-[18px] bg-white p-6">
            <h2 className="font-display text-xl font-semibold">Bitácora administrativa</h2>
            <p className="mt-1 text-xs text-[#71717A]">
              Registra únicamente eventos operativos, nunca preferencias electorales.
            </p>
            <div className="mt-4 divide-y divide-[#F4F4F5]">
              {auditoria.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                >
                  <div>
                    <span className="font-mono-tech font-semibold text-[#0A0A0A]">{ev.accion}</span>
                    <span className="ml-2 text-[#52525B]">{ev.detalle}</span>
                  </div>
                  <span className="font-mono-tech text-[11px] text-[#71717A]">
                    {ev.actor} · {ev.creado_en}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
