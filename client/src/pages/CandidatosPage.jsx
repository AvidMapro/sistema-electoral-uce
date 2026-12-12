import React, { useEffect, useState } from 'react';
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
      <div className="border-y border-[#E2E2DB] py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#66655D]">
        Cargando catálogo de candidaturas…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-[6px] border border-[#E2E2DB] bg-white p-8">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#9B1C1C]">
          Acceso restringido por horario
        </p>
        <h2 className="font-serif-editorial mt-2 text-3xl text-[#141413]">
          Presentación no disponible
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#57564F]">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('resultados')}
          className="mt-6 rounded-[5px] bg-[#141413] px-4 py-2 text-xs font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
        >
          Consultar escrutinio oficial
        </button>
      </div>
    );
  }

  const listasFiltradas =
    selectedLista === 'TODAS'
      ? data.listas
      : data.listas.filter((l) => String(l.numero) === String(selectedLista));

  return (
    <div className="space-y-10">
      {/* Page Masthead + Hairline Segmented Filters */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E2E2DB] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#66655D]">
            Oferta Electoral Vigente · {data.listas.length} Listas
          </p>
          <h1 className="font-serif-editorial mt-1 text-4xl text-[#141413]">
            Candidaturas y Propuestas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#57564F]">
            Cada lista postula 1 Presidente y 8 Directores. Durante la votación podrá combinar
            candidatos de diferentes listas (voto cruzado).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented list tabs */}
          <div className="inline-flex rounded-[5px] border border-[#E2E2DB] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedLista('TODAS')}
              className={`rounded-[4px] px-2.5 py-1.5 font-medium ${
                selectedLista === 'TODAS'
                  ? 'bg-[#141413] text-[#F6F6F3]'
                  : 'text-[#57564F] hover:text-[#141413]'
              }`}
            >
              Todas
            </button>
            {data.listas.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setSelectedLista(String(l.numero))}
                className={`rounded-[4px] px-2.5 py-1.5 font-mono-tabular font-medium ${
                  selectedLista === String(l.numero)
                    ? 'bg-[#141413] text-[#F6F6F3]'
                    : 'text-[#57564F] hover:text-[#141413]'
                }`}
              >
                L{l.numero}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-[5px] border border-[#E2E2DB] bg-white p-0.5 text-xs">
            {[
              { id: 'TODAS', label: 'Todo' },
              { id: 'PRESIDENTE', label: 'Presidente' },
              { id: 'DIRECTOR', label: 'Directores' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDignidadFilter(d.id)}
                className={`rounded-[4px] px-2.5 py-1.5 font-medium ${
                  dignidadFilter === d.id
                    ? 'bg-[#141413] text-[#F6F6F3]'
                    : 'text-[#57564F] hover:text-[#141413]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Editorial List Ledgers */}
      <div className="space-y-10">
        {listasFiltradas.map((lista) => (
          <article
            key={lista.id}
            className="border border-[#E2E2DB] bg-white"
            style={{ borderTop: `3px solid ${lista.color_hex}` }}
          >
            {/* Header Row */}
            <div className="grid gap-6 border-b border-[#E2E2DB] p-6 lg:grid-cols-12">
              <div className="flex items-start gap-5 lg:col-span-6">
                <span className="font-serif-editorial text-5xl leading-none text-[#141413]">
                  {String(lista.numero).padStart(2, '0')}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: lista.color_hex }}
                    />
                    <span className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[#57564F]">
                      Lista {lista.numero} · {lista.siglas}
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#141413]">
                    {lista.nombre}
                  </h2>
                  <p className="mt-1 text-sm text-[#57564F]">{lista.eslogan}</p>
                </div>
              </div>

              {/* Proposals concise list */}
              <div className="lg:col-span-6 lg:border-l lg:border-[#EFEFE9] lg:pl-6">
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                  Ejes del plan de trabajo
                </p>
                <ul className="mt-2 space-y-1.5 text-[13px] text-[#3E3D37]">
                  {(lista.propuestas || []).map((prop, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="font-mono-tabular text-[11px] text-[#66655D]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{prop}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Presidente Spotlight */}
            {(dignidadFilter === 'TODAS' || dignidadFilter === 'PRESIDENTE') && lista.presidente && (
              <div className="border-b border-[#E2E2DB] bg-[#FAFAF8] p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <img
                    src={lista.presidente.foto_url}
                    alt={`${lista.presidente.nombres} ${lista.presidente.apellidos}`}
                    className="h-16 w-16 shrink-0 border border-[#E2E2DB] object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                        Candidato a Presidente
                      </span>
                      <span className="font-mono-tabular border border-[#E2E2DB] bg-white px-1.5 py-0.5 text-[10px] text-[#57564F]">
                        REF · {lista.presidente.codigo_referencia}
                      </span>
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-[#141413]">
                      {lista.presidente.nombres} {lista.presidente.apellidos}
                    </h3>
                    <p className="mt-0.5 text-[13px] text-[#57564F]">{lista.presidente.biografia}</p>
                    <p className="mt-1.5 text-[13px] font-medium text-[#141413]">
                      Propuesta central: {lista.presidente.propuesta_clave}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Directores Architectural Grid */}
            {(dignidadFilter === 'TODAS' || dignidadFilter === 'DIRECTOR') && (
              <div>
                <div className="flex items-center justify-between border-b border-[#EFEFE9] px-6 py-3">
                  <span className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                    Nómina de Directores ({lista.directores.length})
                  </span>
                  <span className="font-mono-tabular text-[10px] text-[#66655D]">
                    SELECCIONABLES EN VOTO CRUZADO
                  </span>
                </div>
                <div className="grid divide-y divide-[#EFEFE9] sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
                  {lista.directores.map((dir) => (
                    <div key={dir.id} className="p-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={dir.foto_url}
                          alt={`${dir.nombres} ${dir.apellidos}`}
                          className="h-10 w-10 shrink-0 border border-[#E2E2DB]"
                        />
                        <div className="min-w-0">
                          <p className="font-mono-tabular text-[10px] font-medium text-[#66655D]">
                            {dir.codigo_referencia} · DIR {String(dir.orden).padStart(2, '0')}
                          </p>
                          <p className="truncate text-[13.5px] font-semibold text-[#141413]">
                            {dir.nombres} {dir.apellidos}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#57564F]">
                        {dir.propuesta_clave}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Special Ballot Options Ledger */}
      <section className="grid divide-y divide-[#E2E2DB] border border-[#E2E2DB] bg-white md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="p-6">
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
            Opción reglamentaria · 01
          </p>
          <h3 className="mt-1 text-base font-semibold text-[#141413]">Voto en Blanco</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-[#57564F]">
            Permite registrar participación sin asignar preferencia en la dignidad de Presidente, en
            la de Directores o en ambas. Se contabiliza en rubro separado dentro del acta de cada
            mesa.
          </p>
        </div>
        <div className="p-6">
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#9B1C1C]">
            Opción reglamentaria · 02
          </p>
          <h3 className="mt-1 text-base font-semibold text-[#141413]">Voto Nulo</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-[#57564F]">
            Disponible de forma expresa por dignidad. Seleccionar más de un Presidente o incumplir
            la cuota de 8 Directores distintos invalida la selección correspondiente.
          </p>
        </div>
      </section>
    </div>
  );
}
