import React, { useEffect, useMemo, useState } from 'react';
import {
  Vote,
  CheckCircle2,
  ShieldCheck,
  Printer,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CircleSlash,
  Ban,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function VotacionPage() {
  const { user, refreshUser, refreshProceso } = useAuth();
  const [oferta, setOferta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [comprobante, setComprobante] = useState(null);

  // Estado de la papeleta
  const [step, setStep] = useState(1); // 1: Presidente, 2: Directores, 3: Confirmar
  const [presTipo, setPresTipo] = useState('VALIDO'); // VALIDO | BLANCO | NULO
  const [presId, setPresId] = useState(null);

  const [dirTipo, setDirTipo] = useState('VALIDO'); // VALIDO | BLANCO | NULO
  const [dirIds, setDirIds] = useState([]);

  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        if (user?.ha_votado) {
          const rec = await apiRequest('/votacion/comprobante');
          if (active) setComprobante(rec.comprobante);
        } else {
          const data = await apiRequest('/presentacion/candidatos');
          if (active) setOferta(data);
        }
      } catch (err) {
        if (active) setLoadError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.ha_votado]);

  const cuposDirectores = oferta?.proceso?.cupos_directores ?? 8;

  const allCandidatesMap = useMemo(() => {
    const map = new Map();
    if (!oferta?.listas) return map;
    for (const l of oferta.listas) {
      if (l.presidente) {
        map.set(l.presidente.id, { ...l.presidente, lista: l });
      }
      for (const d of l.directores) {
        map.set(d.id, { ...d, lista: l });
      }
    }
    return map;
  }, [oferta]);

  const dirCountByLista = useMemo(() => {
    const counts = {};
    for (const id of dirIds) {
      const c = allCandidatesMap.get(id);
      if (c) {
        counts[c.lista.numero] = (counts[c.lista.numero] || 0) + 1;
      }
    }
    return counts;
  }, [dirIds, allCandidatesMap]);

  const toggleDirector = (id) => {
    setDirTipo('VALIDO');
    setSubmitError('');
    setDirIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= cuposDirectores) {
        setSubmitError(
          `Ya alcanzó el máximo de ${cuposDirectores} directores. Desmarque alguno antes de elegir otro.`
        );
        return prev;
      }
      return [...prev, id];
    });
  };

  const selectFullListDirectors = (lista) => {
    setDirTipo('VALIDO');
    setSubmitError('');
    setDirIds(lista.directores.slice(0, cuposDirectores).map((d) => d.id));
  };

  const canProceedStep1 =
    presTipo === 'BLANCO' || presTipo === 'NULO' || (presTipo === 'VALIDO' && presId !== null);

  const canProceedStep2 =
    dirTipo === 'BLANCO' ||
    dirTipo === 'NULO' ||
    (dirTipo === 'VALIDO' && dirIds.length === cuposDirectores);

  const handleConfirmVote = async () => {
    setSubmitError('');
    setSubmitting(true);
    try {
      const payload = {
        presidente: {
          tipo: presTipo,
          candidatoId: presTipo === 'VALIDO' ? presId : null,
        },
        directores: {
          tipo: dirTipo,
          candidatoIds: dirTipo === 'VALIDO' ? dirIds : [],
        },
      };
      const res = await apiRequest('/votacion/emitir', {
        method: 'POST',
        body: payload,
      });
      setComprobante(res.comprobante);
      await Promise.all([refreshUser(), refreshProceso()]);
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Preparando cabina de votación segura...
      </div>
    );
  }

  // Comprobante de participación (si ya votó o acaba de emitir su voto)
  if (comprobante) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-3xl border-2 border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              Participación Registrada · 1 Votante, 1 Voto
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              Comprobante de Participación Electoral
            </h1>
            <p className="mt-1 text-sm text-slate-600">{comprobante.proceso_nombre}</p>
          </div>

          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Código de Verificación de Participación
              </p>
              <p className="mt-1 font-mono text-2xl font-black tracking-widest text-blue-800">
                {comprobante.codigo_comprobante}
              </p>
            </div>

            <dl className="mt-5 grid gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Votante</dt>
                <dd className="font-semibold text-slate-900">{comprobante.votante_nombre}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Cédula</dt>
                <dd className="font-semibold text-slate-900">{comprobante.votante_cedula}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Sede Electoral</dt>
                <dd className="font-semibold text-slate-900">{comprobante.sede_nombre}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Mesa Asignada</dt>
                <dd className="font-semibold text-slate-900">
                  {comprobante.mesa_nombre} (Apellidos {comprobante.rango_mesa})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Fecha de Emisión</dt>
                <dd className="font-semibold text-slate-900">{comprobante.emitido_fecha}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Estado</dt>
                <dd className="font-semibold text-emerald-700">Voto emitido en urna anónima</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
            <p>{comprobante.aviso_secreto}</p>
          </div>

          <div className="no-print mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Imprimir o Guardar PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-600" />
        <h2 className="mt-3 text-lg font-bold text-amber-950">Cabina No Disponible</h2>
        <p className="mt-2 text-sm text-amber-800">{loadError}</p>
      </div>
    );
  }

  const selectedPres = presId ? allCandidatesMap.get(presId) : null;
  const selectedDirs = dirIds.map((id) => allCandidatesMap.get(id)).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Encabezado de cabina y mesa asignada */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Cabina de Votación Secreta
          </p>
          <h1 className="text-lg font-extrabold text-slate-900">
            {user.sede_nombre} · {user.mesa_nombre} (Apellidos {user.rango_mesa})
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {[
            { num: 1, label: '1. Presidente' },
            { num: 2, label: `2. Directores (${dirTipo === 'VALIDO' ? `${dirIds.length}/${cuposDirectores}` : dirTipo})` },
            { num: 3, label: '3. Confirmar' },
          ].map((s) => (
            <div
              key={s.num}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                step === s.num
                  ? 'bg-blue-700 text-white'
                  : step > s.num
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-white text-slate-500 border border-slate-200'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>

      {submitError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {submitError}
        </div>
      )}

      {/* PASO 1: PRESIDENTE */}
      {step === 1 && (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Paso 1: Elija 1 Candidato a Presidente
            </h2>
            <p className="text-sm text-slate-600">
              Seleccione un único candidato presidencial de cualquiera de las listas, o marque Voto
              en Blanco / Voto Nulo.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {oferta.listas.map((lista) => {
              const p = lista.presidente;
              if (!p) return null;
              const selected = presTipo === 'VALIDO' && presId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPresTipo('VALIDO');
                    setPresId(p.id);
                    setSubmitError('');
                  }}
                  className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70 shadow-md ring-2 ring-blue-200'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <img
                    src={p.foto_url}
                    alt={`${p.nombres} ${p.apellidos}`}
                    className="h-16 w-16 shrink-0 rounded-2xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: lista.color_hex }}
                    >
                      Lista {lista.numero} · {lista.siglas}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {p.nombres} {p.apellidos}
                    </h3>
                    <p className="line-clamp-2 text-xs text-slate-600">{p.propuesta_clave}</p>
                  </div>
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <CheckCircle2 className="h-4 w-4" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Opciones especiales Presidente */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setPresTipo('BLANCO');
                setPresId(null);
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                presTipo === 'BLANCO'
                  ? 'border-slate-900 bg-slate-100 ring-2 ring-slate-200'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <CircleSlash className="h-6 w-6 text-slate-600" />
              <div>
                <p className="font-bold text-slate-900">Voto en Blanco (Presidente)</p>
                <p className="text-xs text-slate-600">No asignar preferencia presidencial</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setPresTipo('NULO');
                setPresId(null);
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                presTipo === 'NULO'
                  ? 'border-rose-600 bg-rose-50 ring-2 ring-rose-200'
                  : 'border-slate-200 bg-white hover:border-rose-200'
              }`}
            >
              <Ban className="h-6 w-6 text-rose-600" />
              <div>
                <p className="font-bold text-slate-900">Voto Nulo (Presidente)</p>
                <p className="text-xs text-slate-600">Anular expresamente esta dignidad</p>
              </div>
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continuar a Directores
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* PASO 2: DIRECTORES (8 CUPOS, VOTO CRUZADO) */}
      {step === 2 && (
        <section className="space-y-5">
          <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Paso 2: Elija Exactamente {cuposDirectores} Directores (Voto Cruzado)
              </h2>
              <p className="text-xs text-slate-600">
                Puede combinar candidatos de distintas listas hasta completar {cuposDirectores}{' '}
                selecciones, o marcar Blanco / Nulo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dirTipo === 'VALIDO' ? (
                <>
                  <span
                    className={`rounded-xl px-3 py-1.5 text-sm font-extrabold ${
                      dirIds.length === cuposDirectores
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {dirIds.length} / {cuposDirectores} seleccionados
                  </span>
                  {Object.entries(dirCountByLista).map(([num, count]) => (
                    <span
                      key={num}
                      className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      Lista {num}: {count}
                    </span>
                  ))}
                  {dirIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDirIds([])}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Limpiar
                    </button>
                  )}
                </>
              ) : (
                <span className="rounded-xl bg-slate-900 px-3 py-1.5 text-sm font-bold text-white">
                  Directores: Voto {dirTipo}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-5">
            {oferta.listas.map((lista) => (
              <div
                key={lista.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-white"
                  style={{ backgroundColor: lista.color_hex }}
                >
                  <span className="text-sm font-extrabold">
                    Lista {lista.numero} — {lista.nombre} ({lista.siglas})
                  </span>
                  <button
                    type="button"
                    onClick={() => selectFullListDirectors(lista)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1 text-xs font-bold text-white hover:bg-white/30"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Seleccionar los {lista.directores.length} de esta lista
                  </button>
                </div>

                <div className="grid gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-4">
                  {lista.directores.map((dir) => {
                    const selected = dirTipo === 'VALIDO' && dirIds.includes(dir.id);
                    return (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => toggleDirector(dir.id)}
                        className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50 shadow-sm'
                            : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <img
                          src={dir.foto_url}
                          alt={`${dir.nombres} ${dir.apellidos}`}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-slate-500">
                            {dir.codigo_referencia}
                          </p>
                          <p className="truncate text-sm font-bold text-slate-900">
                            {dir.nombres} {dir.apellidos}
                          </p>
                        </div>
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                            selected
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Blanco y Nulo para Directores */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setDirTipo('BLANCO');
                setDirIds([]);
                setSubmitError('');
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                dirTipo === 'BLANCO'
                  ? 'border-slate-900 bg-slate-100 ring-2 ring-slate-200'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <CircleSlash className="h-6 w-6 text-slate-600" />
              <div>
                <p className="font-bold text-slate-900">Voto en Blanco (Directores)</p>
                <p className="text-xs text-slate-600">Dejar en blanco la dignidad de Directores</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDirTipo('NULO');
                setDirIds([]);
                setSubmitError('');
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${
                dirTipo === 'NULO'
                  ? 'border-rose-600 bg-rose-50 ring-2 ring-rose-200'
                  : 'border-slate-200 bg-white hover:border-rose-200'
              }`}
            >
              <Ban className="h-6 w-6 text-rose-600" />
              <div>
                <p className="font-bold text-slate-900">Voto Nulo (Directores)</p>
                <p className="text-xs text-slate-600">Anular expresamente la dignidad de Directores</p>
              </div>
            </button>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver a Presidente
            </button>
            <button
              type="button"
              disabled={!canProceedStep2}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Revisar y Confirmar Voto
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* PASO 3: CONFIRMACIÓN */}
      {step === 3 && (
        <section className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Paso 3: Confirme su Papeleta Electoral
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Verifique cuidadosamente su selección antes de emitir el voto. Una vez confirmado, el
              registro es <strong>definitivo, anónimo e irreversible</strong>.
            </p>
          </div>

          {/* Resumen Presidente */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Dignidad: Presidente
            </p>
            {presTipo === 'VALIDO' && selectedPres ? (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={selectedPres.foto_url}
                  alt={selectedPres.nombres}
                  className="h-12 w-12 rounded-xl"
                />
                <div>
                  <p className="font-bold text-slate-900">
                    {selectedPres.nombres} {selectedPres.apellidos}
                  </p>
                  <p className="text-xs text-slate-600">
                    Lista {selectedPres.lista.numero} — {selectedPres.lista.nombre}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-base font-bold text-slate-900">Voto {presTipo}</p>
            )}
          </div>

          {/* Resumen Directores */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Dignidad: Directores ({dirTipo === 'VALIDO' ? `${selectedDirs.length} seleccionados` : dirTipo})
            </p>
            {dirTipo === 'VALIDO' ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {selectedDirs.map((d, idx) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <span className="font-semibold text-slate-900">
                      {idx + 1}. {d.nombres} {d.apellidos}
                    </span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-bold text-white"
                      style={{ backgroundColor: d.lista.color_hex }}
                    >
                      L{d.lista.numero} · {d.codigo_referencia}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-base font-bold text-slate-900">Voto {dirTipo}</p>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <p>
              <strong>Garantía de Voto Secreto:</strong> Su elección se almacenará en la urna
              digital sin asociar su cédula ni su nombre. En la misma transacción se marcará su
              participación y se generará su comprobante.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Modificar Selección
            </button>
            <button
              type="button"
              onClick={handleConfirmVote}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              <Vote className="h-4 w-4" />
              {submitting ? 'Registrando voto secreto...' : 'Confirmar y Emitir Voto Definitivo'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
