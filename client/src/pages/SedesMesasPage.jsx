import React, { useEffect, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function SedesMesasPage() {
  const [sedes, setSedes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sedeCodigo, setSedeCodigo] = useState('QUITO');
  const [apellido, setApellido] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    apiRequest('/sedes-mesas')
      .then((res) => setSedes(res.sedes || []))
      .finally(() => setLoading(false));
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!apellido.trim()) return;
    try {
      const res = await apiRequest(
        `/sedes-mesas/consultar?sedeCodigo=${encodeURIComponent(sedeCodigo)}&apellido=${encodeURIComponent(apellido)}`
      );
      setLookupResult(res);
    } catch (err) {
      setLookupError(err.message);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header + Centered Details.so Search Pill */}
      <section className="mx-auto max-w-2xl space-y-5 pt-4 text-center">
        <p className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#71717A]">
          2 SEDES · 8 MESAS ALFABÉTICAS · A–Z SIN SOLAPAMIENTOS
        </p>
        <h1 className="font-display text-4xl font-semibold leading-[0.98] text-[#0A0A0A] sm:text-5xl">
          Encuentra tu mesa por apellido.
        </h1>

        <form
          onSubmit={handleLookup}
          className="mx-auto flex flex-wrap items-center gap-2 rounded-full bg-[#F4F4F5] p-2"
        >
          <div className="inline-flex rounded-full bg-white p-0.5 text-xs font-medium">
            {[
              { code: 'QUITO', label: 'Quito' },
              { code: 'EL_VALLE', label: 'El Valle' },
            ].map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setSedeCodigo(s.code)}
                className={`rounded-full px-3.5 py-2 ${
                  sedeCodigo === s.code
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              placeholder="Ej. Alvarado, Manangón, Quiroz…"
              className="w-full bg-transparent py-2 pl-9 pr-3 text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            aria-label="Consultar mesa"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A0A0A] text-white hover:bg-[#27272A]"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {lookupError && <p className="text-xs font-medium text-[#DC2626]">{lookupError}</p>}

        {lookupResult && (
          <div className="mx-auto flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-[#0A0A0A] px-6 py-4 text-left text-white">
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#D9F99D]">
                INICIAL «{lookupResult.inicial}» · ASIGNACIÓN DIRECTA
              </p>
              <p className="font-display mt-1 text-xl font-semibold">
                {lookupResult.sede.nombre} — {lookupResult.mesa.nombre} ({lookupResult.mesa.rango})
              </p>
              <p className="text-xs text-[#A1A1AA]">{lookupResult.sede.direccion}</p>
            </div>
            <span className="rounded-full bg-[#D9F99D] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#0A0A0A]">
              {lookupResult.mesa.estado}
            </span>
          </div>
        )}
      </section>

      {/* 2 Symmetrical Campus Gallery Frames */}
      {loading ? (
        <div className="py-12 text-center font-mono-tech text-xs uppercase tracking-widest text-[#71717A]">
          Cargando sedes y mesas…
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {sedes.map((sede) => {
            const totalHabilitados = sede.mesas.reduce((acc, m) => acc + Number(m.habilitados), 0);
            const totalPapeletas = sede.mesas.reduce(
              (acc, m) => acc + Number(m.total_papeletas),
              0
            );
            return (
              <section key={sede.id} className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-2 pt-1">
                  <div>
                    <span className="rounded-full bg-white px-2.5 py-1 font-mono-tech text-[10px] uppercase text-[#71717A]">
                      {sede.codigo.replace('_', ' ')}
                    </span>
                    <h2 className="font-display mt-2 text-3xl font-semibold text-[#0A0A0A]">
                      {sede.nombre}
                    </h2>
                    <p className="text-xs text-[#52525B]">{sede.direccion}</p>
                  </div>
                  <div className="text-right font-mono-tech text-xs text-[#52525B]">
                    <p>{totalHabilitados} empadronados</p>
                    <p className="font-semibold text-[#0A0A0A]">{totalPapeletas} papeletas</p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {sede.mesas.map((mesa) => (
                    <div
                      key={mesa.id}
                      className="flex flex-col justify-between rounded-[16px] bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-xs font-medium text-[#71717A]">
                          {mesa.nombre.toUpperCase()}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono-tech text-[10px] font-medium ${
                            mesa.estado === 'ABIERTA'
                              ? 'bg-[#0A0A0A] text-[#D9F99D]'
                              : 'bg-[#F4F4F5] text-[#71717A]'
                          }`}
                        >
                          {mesa.estado}
                        </span>
                      </div>

                      <p className="font-display my-4 text-4xl font-semibold text-[#0A0A0A]">
                        {mesa.rango}
                      </p>

                      <div className="flex items-center justify-between border-t border-[#F4F4F5] pt-3 font-mono-tech text-[11px] text-[#52525B]">
                        <span>Padrón: {mesa.habilitados}</span>
                        <span className="font-semibold text-[#0A0A0A]">
                          Urna: {mesa.total_papeletas}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
