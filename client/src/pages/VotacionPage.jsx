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
          `Cuota completa (${cuposDirectores}/${cuposDirectores}). Desmarque un candidato antes de elegir otro.`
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
      <div className="py-20 text-center font-mono-tech text-xs uppercase tracking-widest text-[#71717A]">
        Preparando cabina de votación…
      </div>
    );
  }

  // Obsidian Digital Pass Receipt
  if (comprobante) {
    return (
      <div className="mx-auto max-w-xl rounded-[26px] bg-[#F4F4F5] p-4 sm:p-5">
        <div className="rounded-[20px] bg-[#0A0A0A] p-7 text-white sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#D9F99D] px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#0A0A0A]">
              PARTICIPACIÓN VERIFICADA
            </span>
            <span className="font-mono-tech text-[11px] text-[#A1A1AA]">1 VOTANTE · 1 VOTO</span>
          </div>

          <h1 className="font-display mt-5 text-3xl font-semibold">Comprobante de Sufragio</h1>
          <p className="mt-1 text-xs text-[#A1A1AA]">{comprobante.proceso_nombre}</p>

          <div className="my-6 rounded-[14px] bg-[#18181B] px-5 py-5 text-center">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
              CÓDIGO DE VERIFICACIÓN
            </p>
            <p className="font-mono-tech mt-2 text-2xl font-semibold tracking-[0.14em] text-[#D9F99D]">
              {comprobante.codigo_comprobante}
            </p>
          </div>

          <dl className="divide-y divide-[#27272A] text-xs">
            {[
              ['Votante', comprobante.votante_nombre],
              ['Cédula', comprobante.votante_cedula],
              ['Sede', comprobante.sede_nombre],
              ['Mesa', `${comprobante.mesa_nombre} (${comprobante.rango_mesa})`],
              ['Fecha', comprobante.emitido_fecha],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#A1A1AA]">{k}</dt>
                <dd className="font-mono-tech text-right font-medium text-white">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-5 rounded-[12px] bg-[#18181B] p-4 text-xs leading-relaxed text-[#D4D4D8]">
            {comprobante.aviso_secreto}
          </p>

          <div className="no-print mt-6 flex justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#0A0A0A] hover:bg-[#D9F99D]"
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
      <div className="mx-auto max-w-xl rounded-[24px] bg-[#F4F4F5] p-5">
        <div className="rounded-[18px] bg-white p-8">
          <span className="rounded-full bg-[#FEE2E2] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#991B1B]">
            NO DISPONIBLE
          </span>
          <p className="mt-3 text-sm text-[#52525B]">{loadError}</p>
        </div>
      </div>
    );
  }

  const selectedPres = presId ? allCandidatesMap.get(presId) : null;
  const selectedDirs = dirIds.map((id) => allCandidatesMap.get(id)).filter(Boolean);

  return (
    <div className="space-y-8">
      {/* Studio Ballot Header + Floating Pill Stepper */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
            CABINA SECRETA · {user.sede_nombre} · {user.mesa_nombre} ({user.rango_mesa})
          </p>
          <h1 className="font-display mt-1.5 text-4xl font-semibold leading-[0.98] text-[#0A0A0A] sm:text-5xl">
            {step === 1
              ? 'Elige 1 Presidente.'
              : step === 2
                ? `Elige ${cuposDirectores} Directores.`
                : 'Confirma tu papeleta.'}
          </h1>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F4F4F5] p-1 font-mono-tech text-xs">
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
              className={`rounded-full px-3.5 py-1.5 ${
                step === s.n
                  ? 'bg-[#0A0A0A] text-[#D9F99D]'
                  : step > s.n
                    ? 'bg-white text-[#0A0A0A]'
                    : 'text-[#71717A]'
              }`}
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {submitError && (
        <div className="rounded-[14px] bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B]">
          {submitError}
        </div>
      )}

      {/* STEP 1: PRESIDENTE */}
      {step === 1 && (
        <section className="space-y-5">
          <div className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
            <div className="grid gap-3.5 sm:grid-cols-2">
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
                    className={`flex items-center gap-4 rounded-[18px] p-5 text-left ${
                      selected
                        ? 'bg-[#0A0A0A] text-white'
                        : 'bg-white text-[#0A0A0A] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <img
                      src={p.foto_url}
                      alt={p.nombres}
                      className="h-14 w-14 shrink-0 rounded-[12px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: selected ? '#D9F99D' : lista.color_hex }}
                        />
                        <span className={selected ? 'text-[#A1A1AA]' : 'text-[#71717A]'}>
                          LISTA 0{lista.numero} · {lista.siglas} · {p.codigo_referencia}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-xl font-semibold">
                        {p.nombres} {p.apellidos}
                      </h3>
                      <p
                        className={`mt-1 line-clamp-2 text-xs ${
                          selected ? 'text-[#D4D4D8]' : 'text-[#52525B]'
                        }`}
                      >
                        {p.propuesta_clave}
                      </p>
                    </div>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        selected
                          ? 'bg-[#D9F99D] text-[#0A0A0A]'
                          : 'bg-[#F4F4F5] text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
              {[
                {
                  tipo: 'BLANCO',
                  title: 'Voto en Blanco — Presidente',
                  desc: 'Participar sin asignar preferencia presidencial.',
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
                    className={`flex items-center justify-between rounded-[16px] p-4 text-left ${
                      active ? 'bg-[#0A0A0A] text-white' : 'bg-white text-[#0A0A0A]'
                    }`}
                  >
                    <div>
                      <p className="font-display text-base font-semibold">{opt.title}</p>
                      <p className={`text-xs ${active ? 'text-[#A1A1AA]' : 'text-[#71717A]'}`}>
                        {opt.desc}
                      </p>
                    </div>
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full ${
                        active ? 'bg-[#D9F99D] text-[#0A0A0A]' : 'bg-[#F4F4F5] text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-3 rounded-full bg-[#0A0A0A] py-2.5 pl-6 pr-2.5 text-sm font-medium text-white hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span>Continuar a Directores</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: DIRECTORES (8 CUPOS, VOTO CRUZADO) */}
      {step === 2 && (
        <section className="space-y-6">
          <div className="sticky top-[68px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-full bg-[#0A0A0A] px-5 py-3 text-white shadow-lg">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
              {dirTipo === 'VALIDO' ? (
                <>
                  <span
                    className={`rounded-full px-3 py-1 font-semibold ${
                      dirIds.length === cuposDirectores
                        ? 'bg-[#D9F99D] text-[#0A0A0A]'
                        : 'bg-[#27272A] text-white'
                    }`}
                  >
                    {dirIds.length} / {cuposDirectores} SELECCIONADOS
                  </span>
                  {Object.entries(dirCountByLista).map(([num, count]) => (
                    <span
                      key={num}
                      className="rounded-full bg-[#18181B] px-2.5 py-1 text-[11px] text-[#D4D4D8]"
                    >
                      L0{num}: {count}
                    </span>
                  ))}
                </>
              ) : (
                <span className="rounded-full bg-[#D9F99D] px-3 py-1 font-semibold text-[#0A0A0A]">
                  DIRECTORES: VOTO {dirTipo}
                </span>
              )}
            </div>

            {dirIds.length > 0 && dirTipo === 'VALIDO' && (
              <button
                type="button"
                onClick={() => setDirIds([])}
                className="rounded-full bg-[#27272A] px-3.5 py-1 text-xs font-medium text-white hover:bg-white hover:text-[#0A0A0A]"
              >
                Limpiar selección
              </button>
            )}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {oferta.listas.map((lista) => (
              <div key={lista.id} className="rounded-[22px] bg-[#F4F4F5] p-3.5 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lista.color_hex }}
                    />
                    <span className="font-display text-base font-semibold text-[#0A0A0A]">
                      Lista 0{lista.numero} · {lista.siglas}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectFullListDirectors(lista)}
                    className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white"
                  >
                    Marcar los {lista.directores.length}
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {lista.directores.map((dir) => {
                    const selected = dirTipo === 'VALIDO' && dirIds.includes(dir.id);
                    return (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() => toggleDirector(dir.id)}
                        className={`flex items-center justify-between gap-2.5 rounded-[14px] p-3 text-left ${
                          selected
                            ? 'bg-[#0A0A0A] text-white'
                            : 'bg-white text-[#0A0A0A] hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`font-mono-tech text-[10px] ${
                              selected ? 'text-[#D9F99D]' : 'text-[#71717A]'
                            }`}
                          >
                            {dir.codigo_referencia}
                          </p>
                          <p className="truncate text-[13px] font-semibold">
                            {dir.nombres} {dir.apellidos}
                          </p>
                        </div>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                            selected
                              ? 'bg-[#D9F99D] text-[#0A0A0A]'
                              : 'bg-[#F4F4F5] text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3.5 rounded-[22px] bg-[#F4F4F5] p-3.5 sm:grid-cols-2">
            {[
              {
                tipo: 'BLANCO',
                title: 'Voto en Blanco — Directores',
                desc: 'Dejar en blanco la dignidad de Directores.',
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
                  className={`flex items-center justify-between rounded-[16px] p-4 text-left ${
                    active ? 'bg-[#0A0A0A] text-white' : 'bg-white text-[#0A0A0A]'
                  }`}
                >
                  <div>
                    <p className="font-display text-base font-semibold">{opt.title}</p>
                    <p className={`text-xs ${active ? 'text-[#A1A1AA]' : 'text-[#71717A]'}`}>
                      {opt.desc}
                    </p>
                  </div>
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full ${
                      active ? 'bg-[#D9F99D] text-[#0A0A0A]' : 'bg-[#F4F4F5] text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-full bg-[#F4F4F5] px-5 py-2.5 text-sm font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver a Presidente
            </button>
            <button
              type="button"
              disabled={!canProceedStep2}
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-3 rounded-full bg-[#0A0A0A] py-2.5 pl-6 pr-2.5 text-sm font-medium text-white hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <span>Revisar y confirmar</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: CONFIRMATION */}
      {step === 3 && (
        <section className="mx-auto max-w-2xl rounded-[24px] bg-[#F4F4F5] p-4 sm:p-5">
          <div className="space-y-6 rounded-[18px] bg-white p-6 sm:p-8">
            <div>
              <span className="rounded-full bg-[#F4F4F5] px-3 py-1 font-mono-tech text-[10px] uppercase text-[#52525B]">
                PASO FINAL · IRREVERSIBLE
              </span>
              <h2 className="font-display mt-3 text-3xl font-semibold text-[#0A0A0A]">
                Resumen de tu elección
              </h2>
            </div>

            <div className="space-y-4">
              <div className="rounded-[14px] bg-[#F4F4F5] p-4">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                  01 · PRESIDENTE
                </p>
                {presTipo === 'VALIDO' && selectedPres ? (
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-display text-lg font-semibold text-[#0A0A0A]">
                      {selectedPres.nombres} {selectedPres.apellidos}
                    </span>
                    <span className="rounded-full bg-[#0A0A0A] px-2.5 py-1 font-mono-tech text-[10px] text-white">
                      L0{selectedPres.lista.numero} · {selectedPres.lista.siglas}
                    </span>
                  </div>
                ) : (
                  <p className="font-display mt-2 text-lg font-semibold text-[#0A0A0A]">
                    Voto {presTipo}
                  </p>
                )}
              </div>

              <div className="rounded-[14px] bg-[#F4F4F5] p-4">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                  02 · DIRECTORES ({dirTipo === 'VALIDO' ? `${selectedDirs.length} cupos` : dirTipo})
                </p>
                {dirTipo === 'VALIDO' ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {selectedDirs.map((d, idx) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between rounded-[10px] bg-white px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[#0A0A0A]">
                          <span className="font-mono-tech mr-1.5 text-[#71717A]">
                            0{idx + 1}
                          </span>
                          {d.nombres} {d.apellidos}
                        </span>
                        <span className="font-mono-tech text-[10px] text-[#71717A]">
                          L0{d.lista.numero}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-display mt-2 text-lg font-semibold text-[#0A0A0A]">
                    Voto {dirTipo}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-[14px] bg-[#0A0A0A] p-4 text-xs leading-relaxed text-[#D4D4D8]">
              Tu voto será almacenado en la urna anónima sin vínculo con tu cédula ni con tu
              comprobante dentro de una sola transacción atómica.
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#F4F4F5] px-5 py-2.5 text-sm font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
              >
                <ArrowLeft className="h-4 w-4" />
                Modificar
              </button>
              <button
                type="button"
                onClick={handleConfirmVote}
                disabled={submitting}
                className="inline-flex items-center gap-3 rounded-full bg-[#0A0A0A] py-2.5 pl-6 pr-2.5 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
              >
                <span>{submitting ? 'Registrando…' : 'Emitir voto secreto'}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D9F99D] text-[#0A0A0A]">
                  <Check className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
