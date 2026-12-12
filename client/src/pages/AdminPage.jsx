import React, { useEffect, useState, useCallback } from 'react';
import {
  Settings,
  Users,
  MapPin,
  ClipboardList,
  Play,
  RotateCcw,
  Plus,
  CheckCircle2,
  AlertCircle,
  History,
  Lock,
  Unlock,
} from 'lucide-react';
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

  // Forms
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
    color_hex: '#0284c7',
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
      showMsg('ok', 'Configuración del proceso electoral actualizada correctamente.');
    } catch (err) {
      showMsg('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleQuickState = async (nuevoEstado) => {
    setBusy(true);
    try {
      await apiRequest('/admin/proceso', {
        method: 'PUT',
        body: { estado: nuevoEstado },
      });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', `Estado del proceso actualizado a ${nuevoEstado}.`);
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
      showMsg('ok', `${mesa.nombre} cambiada a ${nextState}.`);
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
        `${res.mensaje} Cuadratura exacta: ${res.cuadratura.cuadra_exacto ? 'VERIFICADA' : 'REVISAR'}.`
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
      showMsg('ok', 'Rangos alfabéticos actualizados y padrón reasignado sin solapamientos.');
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
      showMsg(
        'ok',
        `Votante registrado y asignado automáticamente a ${res.votante.mesa_nombre} (${res.votante.rango_mesa}).`
      );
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
      showMsg('ok', `Votante ${v.cedula} ${!v.habilitado ? 'habilitado' : 'inhabilitado'}.`);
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
      setNewLista({ numero: '', nombre: '', siglas: '', eslogan: '', color_hex: '#0284c7', propuesta1: '' });
      await Promise.all([loadAll(), refreshProceso()]);
      showMsg('ok', 'Nueva lista registrada correctamente.');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Panel de Administración Electoral</h1>
          <p className="text-sm text-slate-600">
            Gestión de jornada, listas, sedes, 8 mesas, padrón y simulación consolidada.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('resultados')}
          className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Ver Escrutinio Consolidado
        </button>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'control', label: 'Jornada y Simulación', icon: Settings },
          { id: 'listas', label: 'Listas y Candidatos', icon: Users },
          { id: 'sedes', label: 'Sedes y 8 Mesas', icon: MapPin },
          { id: 'padron', label: `Padrón (${padron.length})`, icon: ClipboardList },
          ...(isFullAdmin ? [{ id: 'auditoria', label: 'Auditoría', icon: History }] : []),
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTROL & SIMULACION */}
      {tab === 'control' && proceso && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <form
              onSubmit={handleSaveProceso}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-bold text-slate-900">Configuración del Proceso Electoral</h2>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Nombre de la Elección
                </label>
                <input
                  type="text"
                  disabled={!isFullAdmin}
                  value={procForm.nombre}
                  onChange={(e) => setProcForm({ ...procForm, nombre: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Fecha y Hora de Inicio
                  </label>
                  <input
                    type="datetime-local"
                    disabled={!isFullAdmin}
                    value={procForm.fecha_inicio}
                    onChange={(e) => setProcForm({ ...procForm, fecha_inicio: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Fecha y Hora de Cierre
                  </label>
                  <input
                    type="datetime-local"
                    disabled={!isFullAdmin}
                    value={procForm.fecha_fin}
                    onChange={(e) => setProcForm({ ...procForm, fecha_fin: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Estado</label>
                  <select
                    disabled={!isFullAdmin}
                    value={procForm.estado}
                    onChange={(e) => setProcForm({ ...procForm, estado: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="CONFIGURACION">CONFIGURACION</option>
                    <option value="ABIERTO">ABIERTO</option>
                    <option value="CERRADO">CERRADO</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Cupos de Directores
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
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {isFullAdmin && (
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  Guardar Configuración
                </button>
              )}
            </form>

            {/* Control individual de las 8 mesas */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Control de Apertura / Cierre de Mesas</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {sedes.flatMap((s) =>
                  s.mesas.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {s.nombre} · {m.nombre}
                        </p>
                        <p className="text-xs text-slate-500">
                          Rango {m.rango} · {m.total_papeletas} papeletas
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleMesa(m)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                          m.estado === 'ABIERTA'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {m.estado === 'ABIERTA' ? (
                          <Unlock className="h-3.5 w-3.5" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                        {m.estado}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Acciones rápidas y simulación */}
          <div className="space-y-6 lg:col-span-5">
            {isFullAdmin && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Acciones Rápidas de Jornada</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickState('ABIERTO')}
                    className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Abrir Votación
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickState('CERRADO')}
                    className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Cerrar y Publicar Resultados
                  </button>
                </div>

                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Simulación Controlada de 8 Mesas (T23)
                  </h3>
                  <p className="text-xs text-slate-600">
                    Genera 160 papeletas reproducibles (20 por cada una de las 8 mesas en Quito y El
                    Valle) con voto cruzado entre listas, blancos y nulos, verificando cuadratura
                    exacta.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRunSimulation}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    <Play className="h-4 w-4" />
                    Ejecutar Simulación 8 Mesas
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleResetDemo}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reiniciar Base de Datos Demo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LISTAS Y CANDIDATOS */}
      {tab === 'listas' && (
        <div className="space-y-6">
          {isFullAdmin && (
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleCreateLista}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Plus className="h-4 w-4 text-blue-700" />
                  Crear Nueva Lista
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="N.º"
                    value={newLista.numero}
                    onChange={(e) => setNewLista({ ...newLista, numero: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Siglas"
                    value={newLista.siglas}
                    onChange={(e) => setNewLista({ ...newLista, siglas: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="color"
                    value={newLista.color_hex}
                    onChange={(e) => setNewLista({ ...newLista, color_hex: e.target.value })}
                    className="h-10 w-full rounded-xl border border-slate-300 p-1"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Nombre oficial de la lista"
                  value={newLista.nombre}
                  onChange={(e) => setNewLista({ ...newLista, nombre: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Eslogan"
                  value={newLista.eslogan}
                  onChange={(e) => setNewLista({ ...newLista, eslogan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Propuesta principal"
                  value={newLista.propuesta1}
                  onChange={(e) => setNewLista({ ...newLista, propuesta1: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Guardar Lista
                </button>
              </form>

              <form
                onSubmit={handleCreateCandidato}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Plus className="h-4 w-4 text-emerald-700" />
                  Agregar Candidato a Lista
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newCand.lista_id}
                    onChange={(e) => setNewCand({ ...newCand, lista_id: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Apellidos"
                    value={newCand.apellidos}
                    onChange={(e) => setNewCand({ ...newCand, apellidos: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Código (ej. D9)"
                    value={newCand.codigo_referencia}
                    onChange={(e) => setNewCand({ ...newCand, codigo_referencia: e.target.value })}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Propuesta clave"
                    value={newCand.propuesta_clave}
                    onChange={(e) => setNewCand({ ...newCand, propuesta_clave: e.target.value })}
                    className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Registrar Candidato
                </button>
              </form>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {listas.map((l) => (
              <div key={l.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-lg px-2.5 py-1 text-xs font-bold text-white"
                    style={{ backgroundColor: l.color_hex }}
                  >
                    Lista {l.numero} · {l.siglas}
                  </span>
                  <span className="text-xs text-slate-500">
                    {l.presidente ? '1 Presidente' : 'Sin Presidente'} · {l.directores.length}/8
                    Directores
                  </span>
                </div>
                <h3 className="mt-2 font-bold text-slate-900">{l.nombre}</h3>
                {l.presidente && (
                  <p className="mt-1 text-xs text-slate-700">
                    <strong>Presidente:</strong> {l.presidente.nombres} {l.presidente.apellidos} (
                    {l.presidente.codigo_referencia})
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1">
                  {l.directores.map((d) => (
                    <span
                      key={d.id}
                      className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                    >
                      {d.codigo_referencia}: {d.nombres}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SEDES Y RANGOS DE MESAS */}
      {tab === 'sedes' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {sedes.map((sede) => (
            <div key={sede.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{sede.nombre}</h2>
                <p className="text-xs text-slate-500">
                  Los rangos deben cubrir A–Z sin huecos ni solapamientos.
                </p>
              </div>
              <div className="space-y-2.5">
                {(rangeEdits[sede.id] || []).map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-bold text-slate-800">{m.nombre}</span>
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
                        className="w-12 rounded-lg border border-slate-300 bg-white py-1 text-center font-mono text-sm font-bold uppercase"
                      />
                      <span className="text-slate-400">—</span>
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
                        className="w-12 rounded-lg border border-slate-300 bg-white py-1 text-center font-mono text-sm font-bold uppercase"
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
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Validar y Guardar Rangos ({sede.nombre})
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: PADRÓN ELECTORAL */}
      {tab === 'padron' && (
        <div className="space-y-6">
          {isFullAdmin && (
            <form
              onSubmit={handleAddVoter}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <h2 className="text-base font-bold text-slate-900">
                Registrar Nuevo Estudiante en el Padrón (asignación automática de mesa)
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <input
                  type="text"
                  required
                  placeholder="Cédula (10 dígitos)"
                  value={newVoter.cedula}
                  onChange={(e) => setNewVoter({ ...newVoter, cedula: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Nombres"
                  value={newVoter.nombres}
                  onChange={(e) => setNewVoter({ ...newVoter, nombres: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Apellidos"
                  value={newVoter.apellidos}
                  onChange={(e) => setNewVoter({ ...newVoter, apellidos: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={newVoter.sede_id}
                  onChange={(e) => setNewVoter({ ...newVoter, sede_id: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
                  placeholder="Clave inicial"
                  value={newVoter.clave}
                  onChange={(e) => setNewVoter({ ...newVoter, clave: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Agregar
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Control de Participación del Padrón (sin vínculo con preferencias de voto)
              </h2>
              <input
                type="text"
                value={searchPadron}
                onChange={(e) => setSearchPadron(e.target.value)}
                placeholder="Buscar por cédula, nombre o sede..."
                className="w-64 rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-2">Cédula</th>
                    <th className="py-2 px-2">Estudiante</th>
                    <th className="py-2 px-2">Sede / Mesa</th>
                    <th className="py-2 px-2">Participación</th>
                    <th className="py-2 pl-2 text-right">Habilitación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {padronFiltrado.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 pr-2 font-mono text-xs">{v.cedula}</td>
                      <td className="py-2 px-2 font-medium text-slate-900">
                        {v.apellidos}, {v.nombres}
                      </td>
                      <td className="py-2 px-2 text-slate-600">
                        {v.sede_nombre} · {v.mesa_nombre} ({v.rango_mesa})
                      </td>
                      <td className="py-2 px-2">
                        {v.ha_votado ? (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            YA VOTÓ
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                            PENDIENTE
                          </span>
                        )}
                      </td>
                      <td className="py-2 pl-2 text-right">
                        {isFullAdmin ? (
                          <button
                            type="button"
                            onClick={() => handleToggleHabilitado(v)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              v.habilitado
                                ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                          >
                            {v.habilitado ? 'Habilitado' : 'Inhabilitado'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">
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
      )}

      {/* TAB 5: AUDITORÍA */}
      {tab === 'auditoria' && isFullAdmin && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Bitácora de Auditoría Administrativa</h2>
          <p className="mt-1 text-xs text-slate-500">
            Registra únicamente eventos de configuración, apertura/cierre y simulación. Jamás
            registra preferencias electorales de los votantes.
          </p>
          <div className="mt-4 space-y-2">
            {auditoria.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{ev.accion}</span>{' '}
                  <span className="text-slate-600">— {ev.detalle}</span>
                </div>
                <span className="font-mono text-slate-500">
                  {ev.actor} · {ev.creado_en}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
