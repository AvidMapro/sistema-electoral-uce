import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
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
      <div className="border-b border-[#E2E2DB] pb-6">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.1em] text-[#66655D]">
          Distribución Territorial · 2 Sedes · 8 Mesas
        </p>
        <h1 className="font-serif-editorial mt-1 text-4xl text-[#141413]">
          Sedes y Mesas Electorales
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#57564F]">
          Cada sede cuenta con cuatro mesas ordenadas alfabéticamente por el primer apellido del
          votante, sin solapamientos de la A a la Z.
        </p>
      </div>

      {/* Inline Surname Lookup Strip */}
      <section className="border border-[#E2E2DB] bg-white p-5">
        <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
          Buscador de mesa asignada
        </p>
        <form onSubmit={handleLookup} className="mt-3 flex flex-wrap gap-2.5">
          <select
            value={sedeCodigo}
            onChange={(e) => setSedeCodigo(e.target.value)}
            className="rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] px-3 py-2 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
          >
            <option value="QUITO">Sede Quito</option>
            <option value="EL_VALLE">Sede El Valle</option>
          </select>
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#66655D]" />
            <input
              type="text"
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              placeholder="Primer apellido (ej. Alvarado, Manangón, Quiroz, Villalba)"
              className="w-full rounded-[4px] border border-[#D4D3CA] bg-[#FAFAF8] py-2 pl-9 pr-3 text-sm text-[#141413] placeholder:text-[#78776E] focus:border-[#141413] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-[4px] bg-[#141413] px-5 py-2 text-[13px] font-medium text-[#F6F6F3] hover:bg-[#2A2A27]"
          >
            Consultar
          </button>
        </form>

        {lookupError && (
          <p className="mt-3 border-l-2 border-[#9B1C1C] pl-3 text-xs text-[#9B1C1C]">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEFE9] pt-4">
            <div>
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.08em] text-[#15803D]">
                Asignación confirmada · Inicial «{lookupResult.inicial}»
              </p>
              <p className="mt-0.5 text-base font-semibold text-[#141413]">
                {lookupResult.sede.nombre} — {lookupResult.mesa.nombre}{' '}
                <span className="font-mono-tabular text-sm text-[#57564F]">
                  (Apellidos {lookupResult.mesa.rango})
                </span>
              </p>
              <p className="text-xs text-[#6B6A62]">{lookupResult.sede.direccion}</p>
            </div>
            <span className="font-mono-tabular border border-[#E2E2DB] bg-[#FAFAF8] px-2.5 py-1 text-[11px] text-[#141413]">
              {lookupResult.mesa.estado}
            </span>
          </div>
        )}
      </section>

      {/* Two Architectural Campus Ledgers */}
      {loading ? (
        <div className="py-12 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#66655D]">
          Cargando sedes y mesas…
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          {sedes.map((sede) => {
            const totalHabilitados = sede.mesas.reduce((acc, m) => acc + Number(m.habilitados), 0);
            const totalPapeletas = sede.mesas.reduce(
              (acc, m) => acc + Number(m.total_papeletas),
              0
            );
            return (
              <section key={sede.id} className="border border-[#E2E2DB] bg-white">
                <div className="flex items-start justify-between gap-4 border-b border-[#141413] px-6 py-5">
                  <div>
                    <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
                      CÓDIGO {sede.codigo}
                    </p>
                    <h2 className="font-serif-editorial mt-0.5 text-3xl text-[#141413]">
                      {sede.nombre}
                    </h2>
                    <p className="mt-1 text-xs text-[#6B6A62]">{sede.direccion}</p>
                  </div>
                  <div className="text-right font-mono-tabular text-xs">
                    <p className="text-[#141413]">{totalHabilitados} empadronados</p>
                    <p className="text-[#66655D]">{totalPapeletas} papeletas</p>
                  </div>
                </div>

                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E2DB] bg-[#FAFAF8] font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#66655D]">
                      <th className="px-6 py-2.5 font-medium">Mesa</th>
                      <th className="px-3 py-2.5 font-medium">Apellidos</th>
                      <th className="px-3 py-2.5 font-medium">Estado</th>
                      <th className="px-3 py-2.5 text-right font-medium">Padrón</th>
                      <th className="px-6 py-2.5 text-right font-medium">Urna</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFE9]">
                    {sede.mesas.map((mesa) => (
                      <tr key={mesa.id} className="hover:bg-[#FAFAF8]">
                        <td className="px-6 py-3.5 font-medium text-[#141413]">{mesa.nombre}</td>
                        <td className="font-mono-tabular px-3 py-3.5 text-xs font-semibold text-[#141413]">
                          {mesa.rango}
                        </td>
                        <td className="px-3 py-3.5">
                          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] text-[#57564F]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                mesa.estado === 'ABIERTA' ? 'bg-[#15803D]' : 'bg-[#66655D]'
                              }`}
                            />
                            {mesa.estado}
                          </span>
                        </td>
                        <td className="font-mono-tabular px-3 py-3.5 text-right text-xs text-[#57564F]">
                          {mesa.habilitados}
                        </td>
                        <td className="font-mono-tabular px-6 py-3.5 text-right text-xs font-medium text-[#141413]">
                          {mesa.total_papeletas}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
