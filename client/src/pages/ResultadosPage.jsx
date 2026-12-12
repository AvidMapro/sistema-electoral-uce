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
      <div className="border-y border-[#E2E2DB] py-16 text-center font-mono-tabular text-xs uppercase tracking-widest text-[#66655D]">
        Consolidando actas de las ocho mesas…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl border border-[#E2E2DB] bg-white p-8">
        <p className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[#66655D]">
          Reserva electoral vigente
        </p>
        <h2 className="font-serif-editorial mt-1 text-3xl text-[#141413]">
          Resultados reservados hasta el cierre
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#57564F]">{error}</p>
        <p className="mt-4 border-t border-[#EFEFE9] pt-4 text-xs text-[#6B6A62]">
          El tribunal administrador puede autenticarse para supervisar cifras preliminares o
          ejecutar el cierre oficial de la jornada.
        </p>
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
    name: `L${p.lista_numero} · ${p.codigo_referencia}`,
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
    <div className="space-y-10">
      {/* Masthead */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#141413] pb-6 md:flex-row md:items-end">
        <div>
          <p
            className={`font-mono-tabular text-[11px] font-medium uppercase tracking-[0.12em] ${
              proceso.estado === 'CERRADO' ? 'text-[#15803D]' : 'text-[#9A3412]'
            }`}
          >
            {proceso.etiqueta_oficial}
          </p>
          <h1 className="font-serif-editorial mt-1 text-4xl text-[#141413]">
            Escrutinio y Consolidación Electoral
          </h1>
          <p className="mt-1 text-sm text-[#57564F]">{proceso.nombre}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadResults}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4D3CA] bg-white px-3 py-1.5 font-mono-tabular text-xs text-[#141413] hover:border-[#141413]"
          >
            <RefreshCw className="h-3 w-3" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4D3CA] bg-white px-3 py-1.5 font-mono-tabular text-xs text-[#141413] hover:border-[#141413]"
          >
            <Download className="h-3 w-3" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#D4D3CA] bg-white px-3 py-1.5 font-mono-tabular text-xs text-[#141413] hover:border-[#141413]"
          >
            <Download className="h-3 w-3" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#141413] px-3 py-1.5 font-mono-tabular text-xs text-[#F6F6F3] hover:bg-[#2A2A27]"
          >
            <Printer className="h-3 w-3" />
            Imprimir
          </button>
        </div>
      </div>

      {exportErr && (
        <div className="border-l-2 border-[#9B1C1C] bg-[#FDF2F2] px-4 py-2 text-xs text-[#9B1C1C]">
          {exportErr}
        </div>
      )}

      {/* Scope Filter Strip + Cuadratura */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border border-[#E2E2DB] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[4px] border border-[#E2E2DB] bg-[#FAFAF8] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setSedeFilter('');
                setMesaFilter('');
              }}
              className={`rounded-[3px] px-3 py-1 font-medium ${
                !sedeFilter && !mesaFilter
                  ? 'bg-[#141413] text-[#F6F6F3]'
                  : 'text-[#57564F] hover:text-[#141413]'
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
                className={`rounded-[3px] px-3 py-1 font-medium ${
                  String(sedeFilter) === String(s.sede_id) && !mesaFilter
                    ? 'bg-[#141413] text-[#F6F6F3]'
                    : 'text-[#57564F] hover:text-[#141413]'
                }`}
              >
                {s.nombre}
              </button>
            ))}
          </div>

          <select
            value={mesaFilter}
            onChange={(e) => setMesaFilter(e.target.value)}
            className="rounded-[4px] border border-[#D4D3CA] bg-white px-2.5 py-1.5 text-xs text-[#141413]"
          >
            <option value="">Todas las mesas del ámbito</option>
            {mesasDelFiltroSede.map((m) => (
              <option key={m.mesa_id} value={m.mesa_id}>
                {m.sede_nombre} — {m.nombre} ({m.rango})
              </option>
            ))}
          </select>
        </div>

        <p className="font-mono-tabular text-[11px] text-[#15803D]">
          CUADRATURA VERIFICADA · {cuadratura.suma_mesas_papeletas} PAPELETAS ={' '}
          {cuadratura.consolidado_papeletas} TOTAL
        </p>
      </div>

      {/* KPI Hairline Ledger */}
      <div className="grid grid-cols-2 border border-[#E2E2DB] bg-white lg:grid-cols-4">
        {[
          {
            label: 'Papeletas escrutadas',
            val: String(vista.resumen.total_papeletas),
            sub: `Padrón ámbito: ${vista.resumen.total_habilitados}`,
          },
          {
            label: 'Presidente (Vál / Bl / Nul)',
            val: `${vista.resumen.presidente.validos} / ${vista.resumen.presidente.blancos} / ${vista.resumen.presidente.nulos}`,
            sub: `Total dignidad: ${vista.resumen.presidente.total}`,
          },
          {
            label: 'Directores (Papeletas / Marcas)',
            val: `${vista.resumen.directores.papeletas_validas} · ${vista.resumen.directores.total_marcas}`,
            sub: `Bl: ${vista.resumen.directores.blancos} · Nul: ${vista.resumen.directores.nulos}`,
          },
          {
            label: 'Proclamación Presidente',
            val:
              vista.ganadores.presidente.estado === 'GANADOR_DEFINIDO'
                ? vista.ganadores.presidente.ganador.codigo_referencia
                : vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION'
                  ? 'EMPATE'
                  : 'SIN VOTOS',
            sub:
              vista.ganadores.presidente.estado === 'GANADOR_DEFINIDO'
                ? `${vista.ganadores.presidente.ganador.nombre_completo} (${vista.ganadores.presidente.ganador.porcentaje_validos}%)`
                : 'A la espera de votos válidos',
          },
        ].map((k, idx) => (
          <div
            key={k.label}
            className={`p-5 ${idx > 0 ? 'border-t border-[#E2E2DB] lg:border-l lg:border-t-0' : ''}`}
          >
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[#66655D]">
              {k.label}
            </p>
            <p className="font-mono-tabular mt-1.5 text-xl font-semibold text-[#141413]">{k.val}</p>
            <p className="mt-1 truncate text-xs text-[#6B6A62]">{k.sub}</p>
          </div>
        ))}
      </div>

      {/* SECTION 1: PRESIDENTE */}
      <section className="border border-[#E2E2DB] bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E2DB] pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#141413]">
            01 · Escrutinio Presidencial
          </h2>
          {vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION' && (
            <span className="font-mono-tabular text-xs font-semibold text-[#9B1C1C]">
              EMPATE EN 1.ER LUGAR — REQUIERE DESEMPATE
            </span>
          )}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="h-56 lg:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={presChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#EFEFE9" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#57564F', fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E2E2DB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#66655D', fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 4,
                    border: '1px solid #141413',
                    fontSize: 12,
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Bar dataKey="votos" radius={[2, 2, 0, 0]} maxBarSize={44}>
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
                <tr className="border-b border-[#E2E2DB] font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#66655D]">
                  <th className="py-2 pr-3 font-medium">Candidato</th>
                  <th className="py-2 px-2 font-medium">Lista</th>
                  {!sedeFilter && !mesaFilter && (
                    <>
                      <th className="py-2 px-2 text-right font-medium">Quito</th>
                      <th className="py-2 px-2 text-right font-medium">El Valle</th>
                    </>
                  )}
                  <th className="py-2 px-2 text-right font-medium">Total</th>
                  <th className="py-2 pl-2 text-right font-medium">% Vál.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFE9]">
                {vista.presidentes.map((p, idx) => {
                  const vQ = quito?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const vV = valle?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const isWinner = vista.ganadores.presidente.ganador?.id === p.id;
                  return (
                    <tr key={p.id} className={isWinner ? 'bg-[#FAFAF8]' : ''}>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-tabular text-[11px] text-[#66655D]">
                            0{idx + 1}
                          </span>
                          <span className="font-medium text-[#141413]">{p.nombre_completo}</span>
                          {isWinner && (
                            <span className="font-mono-tabular border border-[#15803D] px-1.5 py-0.5 text-[9px] font-semibold text-[#15803D]">
                              GANADOR
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-2 font-mono-tabular text-xs text-[#57564F]">
                        <span
                          className="mr-1.5 inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: p.color_hex }}
                        />
                        L{p.lista_numero}
                      </td>
                      {!sedeFilter && !mesaFilter && (
                        <>
                          <td className="font-mono-tabular py-3 px-2 text-right text-xs text-[#57564F]">
                            {vQ}
                          </td>
                          <td className="font-mono-tabular py-3 px-2 text-right text-xs text-[#57564F]">
                            {vV}
                          </td>
                        </>
                      )}
                      <td className="font-mono-tabular py-3 px-2 text-right text-sm font-semibold text-[#141413]">
                        {p.votos}
                      </td>
                      <td className="font-mono-tabular py-3 pl-2 text-right text-xs text-[#57564F]">
                        {p.porcentaje_validos}%
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#FAFAF8] text-xs text-[#57564F]">
                  <td colSpan={!sedeFilter && !mesaFilter ? 4 : 2} className="py-2.5 pr-3">
                    Votos en Blanco (Presidente)
                  </td>
                  <td className="font-mono-tabular py-2.5 px-2 text-right font-semibold text-[#141413]">
                    {vista.resumen.presidente.blancos}
                  </td>
                  <td className="py-2.5 pl-2 text-right">—</td>
                </tr>
                <tr className="bg-[#FAFAF8] text-xs text-[#57564F]">
                  <td colSpan={!sedeFilter && !mesaFilter ? 4 : 2} className="py-2.5 pr-3">
                    Votos Nulos (Presidente)
                  </td>
                  <td className="font-mono-tabular py-2.5 px-2 text-right font-semibold text-[#141413]">
                    {vista.resumen.presidente.nulos}
                  </td>
                  <td className="py-2.5 pl-2 text-right">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: DIRECTORES (8 ESCAÑOS) */}
      <section className="border border-[#E2E2DB] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E2DB] pb-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#141413]">
              02 · Escaños de Directores ({proceso.cupos_directores} Curules)
            </h2>
            <p className="mt-0.5 text-xs text-[#6B6A62]">
              Ordenados de mayor a menor votación individual acumulada (voto cruzado).
            </p>
          </div>
          {vista.ganadores.directores.estado === 'EMPATE_EN_CORTE_ESCANOS' && (
            <span className="font-mono-tabular text-xs font-semibold text-[#9B1C1C]">
              EMPATE EN CORTE DEL 8.º ESCAÑO
            </span>
          )}
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topDirChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#EFEFE9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#57564F', fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: '#E2E2DB' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#66655D', fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 4,
                  border: '1px solid #141413',
                  fontSize: 12,
                  fontFamily: 'JetBrains Mono',
                }}
              />
              <Bar dataKey="votos" radius={[2, 2, 0, 0]} maxBarSize={36}>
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
              <tr className="border-b border-[#E2E2DB] font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#66655D]">
                <th className="py-2 pr-2 font-medium">Pos</th>
                <th className="py-2 px-2 font-medium">Candidato</th>
                <th className="py-2 px-2 font-medium">Lista / Cód.</th>
                {!sedeFilter && !mesaFilter && (
                  <>
                    <th className="py-2 px-2 text-right font-medium">Quito</th>
                    <th className="py-2 px-2 text-right font-medium">El Valle</th>
                  </>
                )}
                <th className="py-2 px-2 text-right font-medium">Votos</th>
                <th className="py-2 px-2 text-right font-medium">% Marcas</th>
                <th className="py-2 pl-2 text-right font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFE9]">
              {vista.directores.map((d, idx) => {
                const vQ = quito?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                const vV = valle?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                const isElecto = electosIds.has(d.id);
                const isEmpate = empateDirIds.has(d.id);
                return (
                  <tr key={d.id} className={isElecto ? 'bg-[#FAFAF8]' : ''}>
                    <td className="font-mono-tabular py-2.5 pr-2 text-xs text-[#66655D]">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-[#141413]">{d.nombre_completo}</td>
                    <td className="font-mono-tabular py-2.5 px-2 text-xs text-[#57564F]">
                      <span
                        className="mr-1.5 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: d.color_hex }}
                      />
                      L{d.lista_numero} · {d.codigo_referencia}
                    </td>
                    {!sedeFilter && !mesaFilter && (
                      <>
                        <td className="font-mono-tabular py-2.5 px-2 text-right text-xs text-[#57564F]">
                          {vQ}
                        </td>
                        <td className="font-mono-tabular py-2.5 px-2 text-right text-xs text-[#57564F]">
                          {vV}
                        </td>
                      </>
                    )}
                    <td className="font-mono-tabular py-2.5 px-2 text-right font-semibold text-[#141413]">
                      {d.votos}
                    </td>
                    <td className="font-mono-tabular py-2.5 px-2 text-right text-xs text-[#57564F]">
                      {d.porcentaje_marcas}%
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      {isElecto ? (
                        <span className="font-mono-tabular border border-[#15803D] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803D]">
                          ELECTO
                        </span>
                      ) : isEmpate ? (
                        <span className="font-mono-tabular border border-[#9B1C1C] px-1.5 py-0.5 text-[10px] font-semibold text-[#9B1C1C]">
                          EMPATE
                        </span>
                      ) : (
                        <span className="font-mono-tabular text-xs text-[#C8C7BE]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: 8 MESAS AUDIT LEDGER */}
      <section className="border border-[#E2E2DB] bg-white p-6">
        <div className="border-b border-[#E2E2DB] pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#141413]">
            03 · Acta Desglosada por Mesa (Quito y El Valle)
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E2DB] font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#66655D]">
                <th className="py-2 pr-2 font-medium">Sede</th>
                <th className="py-2 px-2 font-medium">Mesa</th>
                <th className="py-2 px-2 font-medium">Rango</th>
                <th className="py-2 px-2 font-medium">Estado</th>
                <th className="py-2 px-2 text-right font-medium">Papeletas</th>
                <th className="py-2 px-2 text-right font-medium">Pres. V/B/N</th>
                <th className="py-2 px-2 text-right font-medium">Dir. V/B/N</th>
                <th className="py-2 pl-2 text-right font-medium">Marcas Dir.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFE9]">
              {porMesa.map((m) => (
                <tr key={m.mesa_id}>
                  <td className="py-2.5 pr-2 font-medium text-[#141413]">{m.sede_nombre}</td>
                  <td className="py-2.5 px-2 text-[#57564F]">{m.nombre}</td>
                  <td className="font-mono-tabular py-2.5 px-2 text-xs text-[#141413]">{m.rango}</td>
                  <td className="font-mono-tabular py-2.5 px-2 text-[11px] text-[#57564F]">
                    {m.estado}
                  </td>
                  <td className="font-mono-tabular py-2.5 px-2 text-right font-semibold text-[#141413]">
                    {m.total_papeletas}
                  </td>
                  <td className="font-mono-tabular py-2.5 px-2 text-right text-xs text-[#57564F]">
                    {m.presidente.validos}/{m.presidente.blancos}/{m.presidente.nulos}
                  </td>
                  <td className="font-mono-tabular py-2.5 px-2 text-right text-xs text-[#57564F]">
                    {m.directores.validos_papeletas}/{m.directores.blancos}/{m.directores.nulos}
                  </td>
                  <td className="font-mono-tabular py-2.5 pl-2 text-right text-xs font-medium text-[#141413]">
                    {m.directores.total_marcas}
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-[#141413] bg-[#FAFAF8] font-mono-tabular text-xs font-semibold text-[#141413]">
                <td colSpan={4} className="py-3 px-2">
                  TOTAL CONSOLIDADO (8 MESAS)
                </td>
                <td className="py-3 px-2 text-right">{consolidado.resumen.total_papeletas}</td>
                <td className="py-3 px-2 text-right">
                  {consolidado.resumen.presidente.validos}/{consolidado.resumen.presidente.blancos}/
                  {consolidado.resumen.presidente.nulos}
                </td>
                <td className="py-3 px-2 text-right">
                  {consolidado.resumen.directores.papeletas_validas}/
                  {consolidado.resumen.directores.blancos}/{consolidado.resumen.directores.nulos}
                </td>
                <td className="py-3 pl-2 text-right">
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
