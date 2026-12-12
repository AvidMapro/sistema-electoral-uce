import React, { useEffect, useState } from 'react';
import { Lock, Users, CheckCircle2, FileText, Ban, CircleSlash } from 'lucide-react';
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
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Cargando presentación de listas y candidatos...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-amber-950">Presentación No Disponible</h2>
        <p className="mt-2 text-sm text-amber-800">{error}</p>
        <button
          type="button"
          onClick={() => onNavigate('resultados')}
          className="mt-5 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
        >
          Ir a Resultados
        </button>
      </div>
    );
  }

  const listasFiltradas =
    selectedLista === 'TODAS'
      ? data.listas
      : data.listas.filter((l) => String(l.numero) === String(selectedLista));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Presentación de Listas y Candidatos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revise los perfiles y propuestas antes de votar. Recuerde que puede combinar{' '}
            <strong>1 Presidente</strong> y <strong>8 Directores</strong> de diferentes listas (voto
            cruzado).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedLista}
            onChange={(e) => setSelectedLista(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            <option value="TODAS">Todas las listas ({data.listas.length})</option>
            {data.listas.map((l) => (
              <option key={l.id} value={l.numero}>
                Lista {l.numero} — {l.nombre}
              </option>
            ))}
          </select>

          <select
            value={dignidadFilter}
            onChange={(e) => setDignidadFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            <option value="TODAS">Presidente y Directores</option>
            <option value="PRESIDENTE">Solo Presidentes</option>
            <option value="DIRECTOR">Solo Directores</option>
          </select>
        </div>
      </div>

      {/* Listas */}
      <div className="space-y-8">
        {listasFiltradas.map((lista) => (
          <section
            key={lista.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            {/* Header de Lista */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 text-white"
              style={{
                background: `linear-gradient(135deg, ${lista.color_hex}, #0f172a)`,
              }}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                  <span className="text-[10px] uppercase tracking-wider text-white/80">Lista</span>
                  <span className="text-2xl font-black leading-none">{lista.numero}</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-extrabold">{lista.nombre}</h2>
                    {lista.siglas && (
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold">
                        {lista.siglas}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-white/85">{lista.eslogan}</p>
                </div>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold">
                1 Presidente · {lista.directores.length} Directores
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Propuestas de la Lista */}
              {lista.propuestas?.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <FileText className="h-4 w-4 text-blue-600" />
                    Plan de Trabajo y Propuestas de la Lista {lista.numero}
                  </h3>
                  <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {lista.propuestas.map((prop, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: lista.color_hex }}
                        />
                        <span>{prop}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Presidente */}
              {(dignidadFilter === 'TODAS' || dignidadFilter === 'PRESIDENTE') && lista.presidente && (
                <div>
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Candidato a Presidente
                  </h3>
                  <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                    <img
                      src={lista.presidente.foto_url}
                      alt={`${lista.presidente.nombres} ${lista.presidente.apellidos}`}
                      className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-sm"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-lg font-bold text-slate-900">
                          {lista.presidente.nombres} {lista.presidente.apellidos}
                        </h4>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                          Ref. {lista.presidente.codigo_referencia}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{lista.presidente.biografia}</p>
                      <p className="text-sm font-medium text-blue-800">
                        Propuesta clave: {lista.presidente.propuesta_clave}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Directores */}
              {(dignidadFilter === 'TODAS' || dignidadFilter === 'DIRECTOR') && (
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <Users className="h-4 w-4" />
                    Candidatos a Directores ({lista.directores.length})
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {lista.directores.map((dir) => (
                      <div
                        key={dir.id}
                        className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-slate-300 hover:bg-white"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={dir.foto_url}
                            alt={`${dir.nombres} ${dir.apellidos}`}
                            className="h-12 w-12 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0">
                            <span
                              className="inline-block rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                              style={{ backgroundColor: lista.color_hex }}
                            >
                              {dir.codigo_referencia} · Dir. {dir.orden}
                            </span>
                            <p className="truncate text-sm font-bold text-slate-900">
                              {dir.nombres} {dir.apellidos}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                          {dir.propuesta_clave}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Opciones Especiales: Voto en Blanco y Voto Nulo */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-300 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <CircleSlash className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Opción: Voto en Blanco</h3>
              <p className="text-xs text-slate-500">Disponible de forma independiente por dignidad</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            El votante puede ejercer su derecho sin asignar preferencia en la dignidad de{' '}
            <strong>Presidente</strong>, en la dignidad de <strong>Directores</strong>, o en ambas.
            Se contabiliza por separado en el escrutinio de cada mesa y sede.
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <Ban className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Opción: Voto Nulo</h3>
              <p className="text-xs text-slate-500">Anulación explícita o por incumplir reglas</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            El votante puede marcar expresamente <strong>Voto Nulo</strong> en cualquiera de las
            dignidades. Según las reglas electorales, seleccionar más de un Presidente o exceder los
            8 Directores no es válido y se contabiliza separado de los votos válidos.
          </p>
        </div>
      </section>
    </div>
  );
}
