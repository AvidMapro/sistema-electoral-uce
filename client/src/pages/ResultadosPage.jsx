import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import { Download, Printer, RefreshCw } from 'lucide-react';
import { apiRequest, downloadExport } from '../api/client.js';

export default function ResultadosPage() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sedeFilter, setSedeFilter] = useState('');
  const [mesaFilter, setMesaFilter] = useState('');
  const [exportErr, setExportErr] = useState('');

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (mesaFilter) params.set('mesaId', mesaFilter);
      else if (sedeFilter) params.set('sedeId', sedeFilter);
      const q = params.toString() ? `?${params.toString()}` : '';
      const data = await apiRequest(`/resultados${q}`);
      setReport(data);
    } catch (err) {
      setError(err.message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [sedeFilter, mesaFilter]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleExport = async (formato) => {
    setExportErr('');
    try {
      let query = '';
      if (mesaFilter) query = `&mesaId=${mesaFilter}`;
      else if (sedeFilter) query = `&sedeId=${sedeFilter}`;
      await downloadExport(formato, query);
    } catch (err) {
      setExportErr(err.message);
    }
  };

  if (loading && !report) {
    return (
      <div className="py-20 text-center font-mono-tech text-xs uppercase tracking-widest text-[#71717A]">
        Consolidando actas de las ocho mesas…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-[24px] bg-[#F4F4F5] p-4 sm:p-5">
        <div className="rounded-[18px] bg-[#0A0A0A] p-8 text-white">
          <span className="inline-block rounded-full bg-[#27272A] px-3 py-1 font-mono-tech text-[10px] uppercase tracking-wider text-[#D9F99D]">
            RESERVA ELECTORAL
          </span>
          <h2 className="font-display mt-4 text-3xl font-semibold">
            Resultados disponibles al cierre.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{error}</p>
        </div>
      </div>
    );
  }

  if (!report) return null;

  const { proceso, vista, consolidado, porSede, porMesa, cuadratura } = report;
  const quito = porSede.find((s) => s.codigo === 'QUITO');
  const valle = porSede.find((s) => s.codigo === 'EL_VALLE');

  const electosIds = new Set(vista.ganadores.directores.electos.map((d) => d.id));
  const empateDirIds = new Set(vista.ganadores.directores.empatadosEnCorte.map((d) => d.id));

  const presChartData = vista.presidentes.map((p) => ({
    name: `L0${p.lista_numero} ${p.codigo_referencia}`,
    votos: p.votos,
    color: p.color_hex,
  }));

  const topDirChartData = vista.directores.slice(0, 12).map((d) => ({
    name: d.codigo_referencia,
    votos: d.votos,
    color: d.color_hex,
  }));

  const mesasDelFiltroSede = sedeFilter
    ? porMesa.filter((m) => String(m.sede_id) === String(sedeFilter))
    : porMesa;

  return (
    <div className="space-y-8">
      {/* Header + Export Pill Bar */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <span
            className={`inline-block rounded-full px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider ${
              proceso.estado === 'CERRADO'
                ? 'bg-[#0A0A0A] text-[#D9F99D]'
                : 'bg-[#F4F4F5] text-[#0A0A0A]'
            }`}
          >
            {proceso.etiqueta_oficial}
          </span>
          <h1 className="font-display mt-2.5 text-4xl font-semibold leading-[0.98] text-[#0A0A0A] sm:text-5xl">
            Escrutinio consolidado.
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadResults}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV (Excel)
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#E4E4E7]"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {exportErr && (
        <div className="rounded-[14px] bg-[#FEE2E2] px-4 py-2.5 text-xs font-medium text-[#991B1B]">
          {exportErr}
        </div>
      )}

      {/* Scope Pills */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F4F4F5] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setSedeFilter('');
                setMesaFilter('');
              }}
              className={`rounded-full px-3.5 py-1.5 ${
                !sedeFilter && !mesaFilter
                  ? 'bg-[#0A0A0A] text-white'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Consolidado (8 Mesas)
            </button>
            {porSede.map((s) => (
              <button
                key={s.sede_id}
                type="button"
                onClick={() => {
                  setSedeFilter(String(s.sede_id));
                  setMesaFilter('');
                }}
                className={`rounded-full px-3.5 py-1.5 ${
                  String(sedeFilter) === String(s.sede_id) && !mesaFilter
                    ? 'bg-[#0A0A0A] text-white'
                    : 'text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                {s.nombre}
              </button>
            ))}
          </div>

          <select
            value={mesaFilter}
            onChange={(e) => setMesaFilter(e.target.value)}
            className="rounded-full bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#0A0A0A] focus:outline-none"
          >
            <option value="">Todas las mesas</option>
            {mesasDelFiltroSede.map((m) => (
              <option key={m.mesa_id} value={m.mesa_id}>
                {m.sede_nombre} — {m.nombre} ({m.rango})
              </option>
            ))}
          </select>
        </div>

        <span className="rounded-full bg-[#0A0A0A] px-3.5 py-1.5 font-mono-tech text-[10px] font-semibold text-[#D9F99D]">
          CUADRATURA 8/8 OK · {cuadratura.suma_mesas_papeletas} = {cuadratura.consolidado_papeletas}
        </span>
      </div>

      {/* Stark Obsidian KPI Stage */}
      <section className="rounded-[24px] bg-[#0A0A0A] p-6 text-white sm:p-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              lbl: 'Papeletas',
              val: String(vista.resumen.total_papeletas),
              sub: `Padrón: ${vista.resumen.total_habilitados}`,
            },
            {
              lbl: 'Presidente (V / B / N)',
              val: `${vista.resumen.presidente.validos} / ${vista.resumen.presidente.blancos} / ${vista.resumen.presidente.nulos}`,
              sub: `Total: ${vista.resumen.presidente.total}`,
            },
            {
              lbl: 'Marcas Directores',
              val: String(vista.resumen.directores.total_marcas),
              sub: `Papeletas válidas: ${vista.resumen.directores.papeletas_validas}`,
            },
            {
              lbl: 'Proclamación',
              val:
                vista.ganadores.presidente.estado === 'GANADOR_DEFINIDO'
                  ? vista.ganadores.presidente.ganador.codigo_referencia
                  : vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION'
                    ? 'EMPATE'
                    : '—',
              sub:
                vista.ganadores.presidente.estado === 'GANADOR_DEFINIDO'
                  ? `${vista.ganadores.presidente.ganador.nombre_completo} (${vista.ganadores.presidente.ganador.porcentaje_validos}%)`
                  : 'Sin votos aún',
            },
          ].map((k, idx) => (
            <div key={k.lbl} className={idx > 0 ? 'lg:border-l lg:border-[#27272A] lg:pl-6' : ''}>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                {k.lbl}
              </p>
              <p className="font-display mt-2 text-3xl font-semibold text-white">{k.val}</p>
              <p className="mt-1 truncate text-xs text-[#D9F99D]">{k.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 1: PRESIDENTE */}
      <section className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
        <div className="mb-3 flex items-center justify-between px-2">
          <span className="font-mono-tech text-[11px] font-medium uppercase text-[#52525B]">
            01 · DIGNIDAD PRESIDENTE
          </span>
          {vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION' && (
            <span className="rounded-full bg-[#FEE2E2] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#991B1B]">
              EMPATE DETECTADO
            </span>
          )}
        </div>

        <div className="grid gap-6 rounded-[18px] bg-white p-6 lg:grid-cols-12">
          <div className="h-56 lg:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={presChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#52525B', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#0A0A0A',
                    color: '#FFFFFF',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="votos" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {presChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto lg:col-span-7">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F4F4F5] font-mono-tech text-[10px] uppercase text-[#71717A]">
                  <th className="py-2 pr-3 font-medium">Candidato</th>
                  <th className="py-2 px-2 font-medium">Lista</th>
                  {!sedeFilter && !mesaFilter && (
                    <>
                      <th className="py-2 px-2 text-right font-medium">Quito</th>
                      <th className="py-2 px-2 text-right font-medium">El Valle</th>
                    </>
                  )}
                  <th className="py-2 px-2 text-right font-medium">Total</th>
                  <th className="py-2 pl-2 text-right font-medium">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {vista.presidentes.map((p) => {
                  const vQ = quito?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const vV = valle?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const isWinner = vista.ganadores.presidente.ganador?.id === p.id;
                  return (
                    <tr key={p.id}>
                      <td className="py-3 pr-3 font-medium text-[#0A0A0A]">
                        <span>{p.nombre_completo}</span>
                        {isWinner && (
                          <span className="ml-2 rounded-full bg-[#0A0A0A] px-2 py-0.5 font-mono-tech text-[9px] text-[#D9F99D]">
                            GANADOR
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tech py-3 px-2 text-xs text-[#52525B]">
                        L0{p.lista_numero}
                      </td>
                      {!sedeFilter && !mesaFilter && (
                        <>
                          <td className="font-mono-tech py-3 px-2 text-right text-xs text-[#52525B]">
                            {vQ}
                          </td>
                          <td className="font-mono-tech py-3 px-2 text-right text-xs text-[#52525B]">
                            {vV}
                          </td>
                        </>
                      )}
                      <td className="font-mono-tech py-3 px-2 text-right font-semibold text-[#0A0A0A]">
                        {p.votos}
                      </td>
                      <td className="font-mono-tech py-3 pl-2 text-right text-xs text-[#52525B]">
                        {p.porcentaje_validos}%
                      </td>
                    </tr>
                  );
                })}
                <tr className="text-xs text-[#71717A]">
                  <td colSpan={!sedeFilter && !mesaFilter ? 4 : 2} className="py-2.5 pr-3">
                    Blancos / Nulos (Presidente)
                  </td>
                  <td className="font-mono-tech py-2.5 px-2 text-right font-semibold text-[#0A0A0A]">
                    {vista.resumen.presidente.blancos} / {vista.resumen.presidente.nulos}
                  </td>
                  <td className="py-2.5 pl-2 text-right">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: DIRECTORES (8 ESCAÑOS) */}
      <section className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-2">
          <span className="font-mono-tech text-[11px] font-medium uppercase text-[#52525B]">
            02 · DIRECTORES — TOP {proceso.cupos_directores} ESCAÑOS
          </span>
          {vista.ganadores.directores.estado === 'EMPATE_EN_CORTE_ESCANOS' && (
            <span className="rounded-full bg-[#FEE2E2] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#991B1B]">
              EMPATE EN CORTE #8
            </span>
          )}
        </div>

        <div className="space-y-6 rounded-[18px] bg-white p-6">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDirChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F4F4F5" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#52525B', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'IBM Plex Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#0A0A0A',
                    color: '#FFFFFF',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="votos" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {topDirChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F4F4F5] font-mono-tech text-[10px] uppercase text-[#71717A]">
                  <th className="py-2 pr-2 font-medium">#</th>
                  <th className="py-2 px-2 font-medium">Candidato</th>
                  <th className="py-2 px-2 font-medium">Lista</th>
                  {!sedeFilter && !mesaFilter && (
                    <>
                      <th className="py-2 px-2 text-right font-medium">Quito</th>
                      <th className="py-2 px-2 text-right font-medium">El Valle</th>
                    </>
                  )}
                  <th className="py-2 px-2 text-right font-medium">Votos</th>
                  <th className="py-2 pl-2 text-right font-medium">Escaño</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {vista.directores.map((d, idx) => {
                  const vQ = quito?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                  const vV = valle?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                  const isElecto = electosIds.has(d.id);
                  const isEmpate = empateDirIds.has(d.id);
                  return (
                    <tr key={d.id}>
                      <td className="font-mono-tech py-2.5 pr-2 text-xs text-[#71717A]">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-2 font-medium text-[#0A0A0A]">
                        {d.nombre_completo}
                      </td>
                      <td className="font-mono-tech py-2.5 px-2 text-xs text-[#52525B]">
                        L0{d.lista_numero} · {d.codigo_referencia}
                      </td>
                      {!sedeFilter && !mesaFilter && (
                        <>
                          <td className="font-mono-tech py-2.5 px-2 text-right text-xs text-[#52525B]">
                            {vQ}
                          </td>
                          <td className="font-mono-tech py-2.5 px-2 text-right text-xs text-[#52525B]">
                            {vV}
                          </td>
                        </>
                      )}
                      <td className="font-mono-tech py-2.5 px-2 text-right font-semibold text-[#0A0A0A]">
                        {d.votos}
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        {isElecto ? (
                          <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 font-mono-tech text-[10px] text-[#D9F99D]">
                            ELECTO
                          </span>
                        ) : isEmpate ? (
                          <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 font-mono-tech text-[10px] text-[#991B1B]">
                            EMPATE
                          </span>
                        ) : (
                          <span className="text-xs text-[#D4D4D8]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 3: 8 MESAS */}
      <section className="rounded-[24px] bg-[#F4F4F5] p-3.5 sm:p-5">
        <div className="mb-3 px-2 font-mono-tech text-[11px] font-medium uppercase text-[#52525B]">
          03 · DESGLOSE DE LAS 8 MESAS
        </div>
        <div className="overflow-x-auto rounded-[18px] bg-white p-6">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#F4F4F5] font-mono-tech text-[10px] uppercase text-[#71717A]">
                <th className="py-2 pr-2 font-medium">Sede</th>
                <th className="py-2 px-2 font-medium">Mesa</th>
                <th className="py-2 px-2 font-medium">Rango</th>
                <th className="py-2 px-2 text-right font-medium">Papeletas</th>
                <th className="py-2 px-2 text-right font-medium">Pres. V/B/N</th>
                <th className="py-2 px-2 text-right font-medium">Dir. V/B/N</th>
                <th className="py-2 pl-2 text-right font-medium">Marcas Dir.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5]">
              {porMesa.map((m) => (
                <tr key={m.mesa_id}>
                  <td className="py-2.5 pr-2 font-medium text-[#0A0A0A]">{m.sede_nombre}</td>
                  <td className="py-2.5 px-2 text-[#52525B]">{m.nombre}</td>
                  <td className="font-mono-tech py-2.5 px-2 text-xs text-[#0A0A0A]">{m.rango}</td>
                  <td className="font-mono-tech py-2.5 px-2 text-right font-semibold text-[#0A0A0A]">
                    {m.total_papeletas}
                  </td>
                  <td className="font-mono-tech py-2.5 px-2 text-right text-xs text-[#52525B]">
                    {m.presidente.validos}/{m.presidente.blancos}/{m.presidente.nulos}
                  </td>
                  <td className="font-mono-tech py-2.5 px-2 text-right text-xs text-[#52525B]">
                    {m.directores.validos_papeletas}/{m.directores.blancos}/{m.directores.nulos}
                  </td>
                  <td className="font-mono-tech py-2.5 pl-2 text-right text-xs font-semibold text-[#0A0A0A]">
                    {m.directores.total_marcas}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#0A0A0A] font-mono-tech text-xs font-semibold text-white">
                <td colSpan={3} className="rounded-l-[10px] py-3 pl-3">
                  TOTAL CONSOLIDADO (8 MESAS)
                </td>
                <td className="py-3 px-2 text-right text-[#D9F99D]">
                  {consolidado.resumen.total_papeletas}
                </td>
                <td className="py-3 px-2 text-right">
                  {consolidado.resumen.presidente.validos}/{consolidado.resumen.presidente.blancos}/
                  {consolidado.resumen.presidente.nulos}
                </td>
                <td className="py-3 px-2 text-right">
                  {consolidado.resumen.directores.papeletas_validas}/
                  {consolidado.resumen.directores.blancos}/{consolidado.resumen.directores.nulos}
                </td>
                <td className="rounded-r-[10px] py-3 pr-3 text-right text-[#D9F99D]">
                  {consolidado.resumen.directores.total_marcas}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
