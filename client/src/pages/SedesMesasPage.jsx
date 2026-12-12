import React, { useEffect, useState } from 'react';
import { MapPin, Search, CheckCircle2, Lock, Users } from 'lucide-react';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Sedes y Mesas Electorales</h1>
        <p className="mt-1 text-sm text-slate-600">
          Distribución oficial de <strong>2 sedes</strong> (Quito y El Valle) con{' '}
          <strong>4 mesas por sede</strong> (8 mesas totales) organizadas por orden alfabético del
          primer apellido.
        </p>
      </div>

      {/* Buscador de Mesa por Apellido */}
      <section className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-blue-950">
          <Search className="h-4 w-4 text-blue-700" />
          Consulta tu mesa asignada por apellido
        </h2>
        <form onSubmit={handleLookup} className="mt-3 flex flex-wrap gap-3">
          <select
            value={sedeCodigo}
            onChange={(e) => setSedeCodigo(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800"
          >
            <option value="QUITO">Sede Quito</option>
            <option value="EL_VALLE">Sede El Valle</option>
          </select>
          <input
            type="text"
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
            placeholder="Ingrese su primer apellido (ej. Alvarado, Manangón, Quiroz)"
            className="min-w-[260px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Consultar Mesa
          </button>
        </form>

        {lookupError && <p className="mt-3 text-sm font-medium text-red-700">{lookupError}</p>}

        {lookupResult && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-sm">
            <div>
              <p className="font-bold text-slate-900">
                {lookupResult.sede.nombre} — {lookupResult.mesa.nombre} (Apellidos{' '}
                {lookupResult.mesa.rango})
              </p>
              <p className="text-xs text-slate-600">
                Inicial detectada: <strong>{lookupResult.inicial}</strong> ·{' '}
                {lookupResult.sede.direccion}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                lookupResult.mesa.estado === 'ABIERTA'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {lookupResult.mesa.estado}
            </span>
          </div>
        )}
      </section>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Cargando sedes y mesas...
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
              <div
                key={sede.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <MapPin className="h-5 w-5 text-blue-400" />
                      <div>
                        <h2 className="text-lg font-bold">{sede.nombre}</h2>
                        <p className="text-xs text-slate-300">{sede.direccion}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold">
                      {sede.mesas.length} mesas
                    </span>
                  </div>
                  <div className="mt-3 flex gap-4 text-xs text-slate-300">
                    <span>Empadronados: {totalHabilitados}</span>
                    <span>Papeletas registradas: {totalPapeletas}</span>
                  </div>
                </div>

                <div className="grid gap-3 p-5 sm:grid-cols-2">
                  {sede.mesas.map((mesa) => (
                    <div
                      key={mesa.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900">{mesa.nombre}</h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            mesa.estado === 'ABIERTA'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {mesa.estado === 'ABIERTA' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          {mesa.estado}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-extrabold text-blue-700">
                        Apellidos {mesa.rango}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          Padrón: {mesa.habilitados}
                        </span>
                        <span>Papeletas: {mesa.total_papeletas}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
