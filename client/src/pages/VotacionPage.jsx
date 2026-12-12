import React, { useEffect, useMemo, useState } from 'react';
import { Check, Printer, ArrowLeft, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function VotacionPage() {
  const { user, refreshUser, refreshProceso } = useAuth();
  const [oferta, setOferta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [comprobante, setComprobante] = useState(null);

  const [step, setStep] = useState(1);
  const [presTipo, setPresTipo] = useState('VALIDO');
  const [presId, setPresId] = useState(null);

  const [dirTipo, setDirTipo] = useState('VALIDO');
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
      if (l.presidente) map.set(l.presidente.id, { ...l.presidente, lista: l });
      for (const d of l.directores) map.set(d.id, { ...d, lista: l });
    }
    return map;
  }, [oferta]);

  const dirCountByLista = useMemo(() => {
    const counts = {};
    for (const id of dirIds) {
      const c = allCandidatesMap.get(id);
      if (c) counts[c.lista.numero] = (counts[c.lista.numero] || 0) + 1;
    }
    return counts;
  }, [dirIds, allCandidatesMap]);

  const toggleDirector = (id) => {
    setDirTipo('VALIDO');
    setSubmitError('');
    setDirIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= cuposDirectores) {
        setSubmitError(
          `Cuota completa (${cuposDirectores}/${cuposDirectores}). Desmarque un candidato antes de seleccionar otro.`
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
      const res = await apiRequest('/votacion/emitir', { method: 'POST', body: payload });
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
      <div className="border-y border-[#E2E2DB] py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#66655D]">
        Preparando papeleta electoral…
      </div>
    );
  }

  // Official Swiss Paper Receipt
  if (comprobante) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="border border-[#141413] bg-white p-8">
          <div className="flex items-start justify-between border-b border-[#E2E2DB] pb-5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#15803D]">
                Certificado de Participación · 1 Votante, 1 Voto
              </p>
              <h1 className="font-serif-editorial mt-1 text-3xl text-[#141413]">
                Comprobante de Sufragio
              </h1>
              <p className="mt-1 text-xs text-[#6B6A62]">{comprobante.proceso_nombre}</p>
            </div>
            <span className="h-8 w-[3px] bg-[#9B1C1C]" aria-hidden="true" />
          </div>

          <div className="my-6 border-y border-dashed border-[#C8C7BE] py-5 text-center">
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-[#66655D]">
              Código de Verificación
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold tracking-[0.14em] text-[#141413]">
              {comprobante.codigo_comprobante}
            </p>
          </div>

          <dl className="divide-y divide-[#EFEFE9] text-[13px]">
            {[
              ['Votante', comprobante.votante_nombre],
              ['Cédula', comprobante.votante_cedula],
              ['Sede electoral', comprobante.sede_nombre],
              ['Mesa asignada', `${comprobante.mesa_nombre} (${comprobante.rango_mesa})`],
              ['Fecha de emisión', comprobante.emitido_fecha],
              ['Estado en urna', 'Registrado en urna anónima'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#6B6A62]">{k}</dt>
                <dd className="font-mono-tabular text-right font-medium text-[#141413]">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 border-l-2 border-[#141413] bg-[#FAFAF8] px-4 py-3 text-xs leading-relaxed text-[#57564F]">
            {comprobante.aviso_secreto}
          </p>

          <div className="no-print mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-[5px] bg-[#141413] px-4 py-2 text-xs font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir comprobante
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl border border-[#E2E2DB] bg-white p-8">
        <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#9B1C1C]">
          Cabina no disponible
        </p>
        <p className="mt-2 text-sm text-[#57564F]">{loadError}</p>
      </div>
    );
  }

  const selectedPres = presId ? allCandidatesMap.get(presId) : null;
  const selectedDirs = dirIds.map((id) => allCandidatesMap.get(id)).filter(Boolean);

  return (
    <div className="space-y-8">
      {/* Ballot Header Ledger */}
      <div className="border-b border-[#141413] pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#66655D]">
              Papeleta Digital Oficial · {user.sede_nombre} · {user.mesa_nombre} ({user.rango_mesa})
            </p>
            <h1 className="font-serif-editorial mt-1 text-4xl text-[#141413]">
              {step === 1
                ? 'Dignidad I — Presidente'
                : step === 2
                  ? 'Dignidad II — Directores (8 cupos)'
                  : 'Revisión y Confirmación Final'}
            </h1>
          </div>

          <div className="flex items-center gap-4 font-mono-tabular text-xs">
            {[
              { n: 1, label: '01 Presidente' },
              {
                n: 2,
                label: `02 Directores (${dirTipo === 'VALIDO' ? `${dirIds.length}/${cuposDirectores}` : dirTipo})`,
              },
              { n: 3, label: '03 Confirmar' },
            ].map((s) => (
              <span
                key={s.n}
                className={`border-b-2 pb-1 ${
                  step === s.n
                    ? 'border-[#141413] font-semibold text-[#141413]'
                    : step > s.n
                      ? 'border-[#15803D] text-[#15803D]'
                      : 'border-transparent text-[#66655D]'
                }`}
              >
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {submitError && (
        <div className="border-l-2 border-[#9B1C1C] bg-[#FDF2F2] px-4 py-3 text-xs text-[#9B1C1C]">
          {submitError}
        </div>
      )}

      {/* STEP 1: PRESIDENTE */}
      {step === 1 && (
        <section className="space-y-6">
          <p className="text-sm text-[#57564F]">
            Marque un único candidato presidencial de cualquiera de las listas, o seleccione Voto en
            Blanco / Voto Nulo.
          </p>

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
                  style={{ borderLeft: `3px solid ${lista.color_hex}` }}
                  className={`flex items-center gap-4 border p-4 text-left ${
                    selected
                      ? 'border-[#141413] bg-[#F0F0EA]'
                      : 'border-[#E2E2DB] bg-white hover:border-[#78776E]'
                  }`}
                >
                  <img
                    src={p.foto_url}
                    alt={p.nombres}
                    className="h-14 w-14 shrink-0 border border-[#E2E2DB]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#6B6A62]">
                      Lista {lista.numero} · {lista.siglas} · {p.codigo_referencia}
                    </p>
                    <p className="mt-0.5 text-[15px] font-semibold text-[#141413]">
                      {p.nombres} {p.apellidos}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#57564F]">{p.propuesta_clave}</p>
                  </div>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border ${
                      selected
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#C8C7BE] bg-white'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                tipo: 'BLANCO',
                title: 'Voto en Blanco — Presidente',
                desc: 'No asignar preferencia en esta dignidad.',
              },
              {
                tipo: 'NULO',
                title: 'Voto Nulo — Presidente',
                desc: 'Anular expresamente la dignidad presidencial.',
              },
            ].map((opt) => {
              const active = presTipo === opt.tipo;
              return (
                <button
                  key={opt.tipo}
                  type="button"
                  onClick={() => {
                    setPresTipo(opt.tipo);
                    setPresId(null);
                  }}
                  className={`flex items-center justify-between border p-4 text-left ${
                    active
                      ? 'border-[#141413] bg-[#F0F0EA]'
                      : 'border-[#E2E2DB] bg-white hover:border-[#78776E]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">{opt.title}</p>
                    <p className="text-xs text-[#6B6A62]">{opt.desc}</p>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-[3px] border ${
                      active
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#C8C7BE] bg-white'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-[#E2E2DB] pt-5">
            <button
              type="button"
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-[5px] bg-[#141413] px-5 py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente: Directores
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: DIRECTORES (8 CUPOS, VOTO CRUZADO) */}
      {step === 2 && (
        <section className="space-y-6">
          {/* Sticky precision counter strip */}
          <div className="sticky top-[57px] z-20 flex flex-wrap items-center justify-between gap-3 border border-[#E2E2DB] bg-white/95 px-5 py-3.5 backdrop-blur-sm">
            <div>
              <p className="text-sm font-semibold text-[#141413]">
                Seleccione exactamente {cuposDirectores} Directores (voto cruzado permitido)
              </p>
              <p className="text-xs text-[#6B6A62]">
                Combine candidatos de distintas listas o marque Blanco / Nulo al final.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-xs">
              {dirTipo === 'VALIDO' ? (
                <>
                  <span
                    className={`border px-2.5 py-1 font-semibold ${
                      dirIds.length === cuposDirectores
                        ? 'border-[#15803D] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#141413] bg-[#FAFAF8] text-[#141413]'
                    }`}
                  >
                    {dirIds.length} / {cuposDirectores}
                  </span>
                  {Object.entries(dirCountByLista).map(([num, count]) => (
                    <span
                      key={num}
                      className="border border-[#E2E2DB] bg-[#FAFAF8] px-2 py-1 text-[11px] text-[#57564F]"
                    >
                      L{num}:{count}
                    </span>
                  ))}
                  {dirIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDirIds([])}
                      className="border border-[#D4D3CA] px-2 py-1 text-[11px] text-[#57564F] hover:border-[#141413] hover:text-[#141413]"
                    >
                      Limpiar
                    </button>
                  )}
                </>
              ) : (
                <span className="border border-[#141413] bg-[#141413] px-2.5 py-1 text-[#F6F6F3]">
                  DIRECTORES: {dirTipo}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {oferta.listas.map((lista) => (
              <div
                key={lista.id}
                className="border border-[#E2E2DB] bg-white"
                style={{ borderTop: `3px solid ${lista.color_hex}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2DB] px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[#141413]">
                      LISTA {String(lista.numero).padStart(2, '0')}
                    </span>
                    <span className="text-xs text-[#6B6A62]">
                      — {lista.nombre} ({lista.siglas})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectFullListDirectors(lista)}
                    className="font-mono-tabular text-[11px] text-[#57564F] underline underline-offset-4 hover:text-[#141413]"
                  >
                    Marcar los {lista.directores.length} de esta lista
                  </button>
                </div>

                <div className="grid divide-y divide-[#EFEFE9] sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
                  {lista.directores.map((dir) => {
                    const selected = dirTipo === 'VALIDO' && dirIds.includes(dir.id);
                    return (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => toggleDirector(dir.id)}
                        className={`flex items-center justify-between gap-3 p-3.5 text-left ${
                          selected ? 'bg-[#F0F0EA]' : 'bg-white hover:bg-[#FAFAF8]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-mono-tabular text-[10px] text-[#66655D]">
                            {dir.codigo_referencia}
                          </p>
                          <p className="truncate text-[13px] font-medium text-[#141413]">
                            {dir.nombres} {dir.apellidos}
                          </p>
                        </div>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] border ${
                            selected
                              ? 'border-[#141413] bg-[#141413] text-white'
                              : 'border-[#C8C7BE] bg-white'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                tipo: 'BLANCO',
                title: 'Voto en Blanco — Directores',
                desc: 'No asignar preferencia en los 8 escaños.',
              },
              {
                tipo: 'NULO',
                title: 'Voto Nulo — Directores',
                desc: 'Anular expresamente la dignidad de Directores.',
              },
            ].map((opt) => {
              const active = dirTipo === opt.tipo;
              return (
                <button
                  key={opt.tipo}
                  type="button"
                  onClick={() => {
                    setDirTipo(opt.tipo);
                    setDirIds([]);
                    setSubmitError('');
                  }}
                  className={`flex items-center justify-between border p-4 text-left ${
                    active
                      ? 'border-[#141413] bg-[#F0F0EA]'
                      : 'border-[#E2E2DB] bg-white hover:border-[#78776E]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">{opt.title}</p>
                    <p className="text-xs text-[#6B6A62]">{opt.desc}</p>
                  </div>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-[3px] border ${
                      active
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#C8C7BE] bg-white'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-[#E2E2DB] pt-5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-[5px] border border-[#D4D3CA] bg-white px-4 py-2.5 text-[13px] font-medium text-[#141413] hover:border-[#141413]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Presidente
            </button>
            <button
              type="button"
              disabled={!canProceedStep2}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 rounded-[5px] bg-[#141413] px-5 py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Revisar y confirmar
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: CONFIRMATION */}
      {step === 3 && (
        <section className="mx-auto max-w-2xl border border-[#141413] bg-white p-7 space-y-6">
          <div className="border-b border-[#E2E2DB] pb-4">
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#66655D]">
              Verificación previa a la emisión definitiva
            </p>
            <h2 className="font-serif-editorial mt-1 text-3xl text-[#141413]">
              Resumen de Papeleta
            </h2>
          </div>

          <div className="space-y-5">
            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                01 · Presidente
              </p>
              {presTipo === 'VALIDO' && selectedPres ? (
                <div className="mt-2 flex items-center justify-between border border-[#E2E2DB] bg-[#FAFAF8] px-4 py-3">
                  <span className="font-semibold text-[#141413]">
                    {selectedPres.nombres} {selectedPres.apellidos}
                  </span>
                  <span className="font-mono-tabular text-xs text-[#57564F]">
                    Lista {selectedPres.lista.numero} ({selectedPres.lista.siglas})
                  </span>
                </div>
              ) : (
                <p className="mt-2 border border-[#E2E2DB] bg-[#FAFAF8] px-4 py-3 font-mono-tabular text-sm font-medium text-[#141413]">
                  VOTO {presTipo}
                </p>
              )}
            </div>

            <div>
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                02 · Directores ({dirTipo === 'VALIDO' ? `${selectedDirs.length} cupos` : dirTipo})
              </p>
              {dirTipo === 'VALIDO' ? (
                <ol className="mt-2 divide-y divide-[#EFEFE9] border border-[#E2E2DB] bg-[#FAFAF8] text-sm">
                  {selectedDirs.map((d, idx) => (
                    <li key={d.id} className="flex items-center justify-between px-4 py-2">
                      <span>
                        <span className="font-mono-tabular mr-2.5 text-xs text-[#66655D]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-medium text-[#141413]">
                          {d.nombres} {d.apellidos}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-xs text-[#57564F]">
                        L{d.lista.numero} · {d.codigo_referencia}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 border border-[#E2E2DB] bg-[#FAFAF8] px-4 py-3 font-mono-tabular text-sm font-medium text-[#141413]">
                  VOTO {dirTipo}
                </p>
              )}
            </div>
          </div>

          <p className="border-l-2 border-[#141413] bg-[#FAFAF8] px-4 py-3 text-xs leading-relaxed text-[#57564F]">
            Al confirmar, el voto se depositará en la urna anónima sin vínculo con su cédula y su
            participación quedará registrada de manera irreversible.
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-[5px] border border-[#D4D3CA] bg-white px-4 py-2.5 text-[13px] font-medium text-[#141413] hover:border-[#141413]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Modificar
            </button>
            <button
              type="button"
              onClick={handleConfirmVote}
              disabled={submitting}
              className="rounded-[5px] bg-[#141413] px-6 py-2.5 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27] disabled:opacity-50"
            >
              {submitting ? 'Registrando voto secreto…' : 'Confirmar y emitir voto definitivo'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
