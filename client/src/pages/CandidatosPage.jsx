import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function CandidatosPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedLista, setSelectedLista] = useState('TODAS');
  const [dignidadFilter, setDignidadFilter] = useState('TODAS');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest('/presentacion/candidatos')
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center font-mono-tech text-xs uppercase tracking-widest text-[#71717A]">
        Cargando candidaturas…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-[24px] bg-[#F4F4F5] p-4">
        <div className="rounded-[18px] bg-white p-8">
          <span className="inline-block rounded-full bg-[#0A0A0A] px-3 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#D9F99D]">
            FUERA DE HORARIO
          </span>
          <h2 className="font-display mt-4 text-3xl font-semibold text-[#0A0A0A]">
            Presentación no disponible
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#52525B]">{error}</p>
          <button
            type="button"
            onClick={() => onNavigate('resultados')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#27272A]"
          >
            Ver escrutinio oficial
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  const listasFiltradas =
    selectedLista === 'TODAS'
      ? data.listas
      : data.listas.filter((l) => String(l.numero) === String(selectedLista));

  return (
    <div className="space-y-10">
      {/* Details.so-style Gallery Header + Horizontal Pill Filters */}
      <section className="flex flex-col justify-between gap-6 pt-2 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
            OFERTA ELECTORAL · {data.listas.length} LISTAS · 36 CANDIDATOS
          </p>
          <h1 className="font-display mt-2 text-4xl font-semibold leading-[0.98] text-[#0A0A0A] sm:text-5xl">
            Candidaturas y propuestas.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F4F4F5] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setSelectedLista('TODAS')}
              className={`rounded-full px-3.5 py-1.5 ${
                selectedLista === 'TODAS'
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Todas
            </button>
            {data.listas.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedLista(String(l.numero))}
                className={`rounded-full px-3 py-1.5 font-mono-tech ${
                  selectedLista === String(l.numero)
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                L0{l.numero}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F5] p-1 text-xs font-medium">
            {[
              { id: 'TODAS', label: 'Todo' },
              { id: 'PRESIDENTE', label: 'Presidente' },
              { id: 'DIRECTOR', label: 'Directores' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDignidadFilter(d.id)}
                className={`rounded-full px-3.5 py-1.5 ${
                  dignidadFilter === d.id
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2-Column Symmetrical Gallery Frames (details.so signature layout) */}
      <div className={`grid gap-6 ${listasFiltradas.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {listasFiltradas.map((lista) => (
          <article key={lista.id} className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
            {/* Corner metadata tags */}
            <div className="mb-3.5 flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] font-medium uppercase text-[#0A0A0A]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: lista.color_hex }}
                  />
                  LISTA 0{lista.numero}
                </span>
                <span className="rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] uppercase text-[#71717A]">
                  {lista.siglas}
                </span>
              </div>
              <span className="font-mono-tech text-[10px] uppercase text-[#71717A]">
                1 PRES · {lista.directores.length} DIR
              </span>
            </div>

            {/* Inset pure-white card */}
            <div className="rounded-[18px] bg-white p-6 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0A0A0A]">
                  {lista.nombre}
                </h2>
                <p className="mt-1 text-sm text-[#52525B]">{lista.eslogan}</p>
              </div>

              {/* Proposals */}
              {lista.propuestas?.length > 0 && (
                <div className="space-y-2 rounded-[14px] bg-[#F4F4F5] p-4">
                  <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                    PLAN DE TRABAJO
                  </p>
                  <ul className="space-y-1.5 text-[13px] text-[#27272A]">
                    {lista.propuestas.map((prop, idx) => (
                      <li key={idx} className="flex gap-2.5">
                        <span className="font-mono-tech text-[11px] text-[#71717A]">
                          0{idx + 1}
                        </span>
                        <span>{prop}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Presidente Spotlight */}
              {(dignidadFilter === 'TODAS' || dignidadFilter === 'PRESIDENTE') && lista.presidente && (
                <div className="flex items-center gap-4 rounded-[14px] bg-[#0A0A0A] p-4 text-white">
                  <img
                    src={lista.presidente.foto_url}
                    alt={lista.presidente.nombres}
                    className="h-14 w-14 shrink-0 rounded-[12px] border border-[#27272A]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#D9F99D] px-2 py-0.5 font-mono-tech text-[9px] font-semibold uppercase text-[#0A0A0A]">
                        PRESIDENTE
                      </span>
                      <span className="font-mono-tech text-[10px] text-[#A1A1AA]">
                        {lista.presidente.codigo_referencia}
                      </span>
                    </div>
                    <h3 className="font-display mt-1 truncate text-lg font-semibold text-white">
                      {lista.presidente.nombres} {lista.presidente.apellidos}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#D4D4D8]">
                      {lista.presidente.propuesta_clave}
                    </p>
                  </div>
                </div>
              )}

              {/* Directores Grid */}
              {(dignidadFilter === 'TODAS' || dignidadFilter === 'DIRECTOR') && (
                <div>
                  <p className="mb-3 font-mono-tech text-[10px] uppercase tracking-wider text-[#71717A]">
                    DIRECTORES ({lista.directores.length}) — COMBINABLES EN VOTO CRUZADO
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {lista.directores.map((dir) => (
                      <div
                        key={dir.id}
                        className="rounded-[12px] bg-[#F4F4F5] p-3 hover:bg-[#EAEAE8]"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={dir.foto_url}
                            alt={dir.nombres}
                            className="h-9 w-9 shrink-0 rounded-[8px]"
                          />
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[10px] text-[#71717A]">
                              {dir.codigo_referencia}
                            </p>
                            <p className="truncate text-[13px] font-semibold text-[#0A0A0A]">
                              {dir.nombres} {dir.apellidos}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 line-clamp-2 text-[11.5px] leading-snug text-[#52525B]">
                          {dir.propuesta_clave}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Special Ballot Options (Stark Obsidian Banner) */}
      <section className="rounded-[24px] bg-[#0A0A0A] p-6 text-white sm:p-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-[#27272A] px-2.5 py-1 font-mono-tech text-[10px] uppercase text-[#D9F99D]">
              OPCIÓN 01
            </span>
            <h3 className="font-display mt-3 text-2xl font-semibold">Voto en Blanco</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
              Disponible de manera independiente para Presidente y para Directores. Certifica tu
              participación electoral sin asignar voto a ninguna lista.
            </p>
          </div>
          <div className="border-t border-[#27272A] pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <span className="inline-block rounded-full bg-[#27272A] px-2.5 py-1 font-mono-tech text-[10px] uppercase text-[#FCA5A5]">
              OPCIÓN 02
            </span>
            <h3 className="font-display mt-3 text-2xl font-semibold">Voto Nulo</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
              Puedes marcar expresamente nulo en cualquier dignidad. Escoger más de un Presidente o
              no completar exactamente 8 Directores distintos invalida la dignidad.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
