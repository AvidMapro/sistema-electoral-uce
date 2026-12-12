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
import {
  Lock,
  Download,
  Printer,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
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
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Calculando escrutinio consolidado...
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Resultados Reservados hasta el Cierre</h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <p className="mt-3 text-xs text-slate-500">
          Si es administrador electoral, inicie sesión para revisar resultados preliminares o cerrar
          la jornada.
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
    name: `L${p.lista_numero} ${p.codigo_referencia}`,
    candidato: p.nombre_completo,
    votos: p.votos,
    color: p.color_hex,
  }));

  const topDirChartData = vista.directores.slice(0, 12).map((d) => ({
    name: `${d.codigo_referencia} (L${d.lista_numero})`,
    candidato: d.nombre_completo,
    votos: d.votos,
    color: d.color_hex,
  }));

  const mesasDelFiltroSede = sedeFilter
    ? porMesa.filter((m) => String(m.sede_id) === String(sedeFilter))
    : porMesa;

  return (
    <div className="space-y-6">
      {/* Encabezado y Etiqueta Preliminar vs Oficial */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${
              proceso.estado === 'CERRADO'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {proceso.estado === 'CERRADO' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {proceso.etiqueta_oficial}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            Conteo y Consolidación Electoral
          </h1>
          <p className="text-sm text-slate-600">{proceso.nombre}</p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadResults}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV (Excel)
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {exportErr && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {exportErr}
        </div>
      )}

      {/* Filtros por Sede / Mesa + Indicador de Cuadratura */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sedeFilter}
            onChange={(e) => {
              setSedeFilter(e.target.value);
              setMesaFilter('');
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            <option value="">Consolidado General (Quito + El Valle · 8 Mesas)</option>
            {porSede.map((s) => (
              <option key={s.sede_id} value={s.sede_id}>
                {s.nombre} (4 Mesas)
              </option>
            ))}
          </select>

          <select
            value={mesaFilter}
            onChange={(e) => setMesaFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          >
            <option value="">Todas las mesas del ámbito</option>
            {mesasDelFiltroSede.map((m) => (
              <option key={m.mesa_id} value={m.mesa_id}>
                {m.sede_nombre} — {m.nombre} ({m.rango})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Cuadratura verificada: {cuadratura.suma_mesas_papeletas} papeletas en{' '}
          {cuadratura.total_mesas} mesas = {cuadratura.consolidado_papeletas} total general
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Papeletas Contabilizadas</p>
          <p className="mt-1 text-3xl font-black text-slate-900">{vista.resumen.total_papeletas}</p>
          <p className="mt-1 text-xs text-slate-500">
            Padrón ámbito: {vista.resumen.total_habilitados}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Presidente (Válidos / Bl. / Nul.)</p>
          <p className="mt-1 text-2xl font-black text-blue-700">
            {vista.resumen.presidente.validos}{' '}
            <span className="text-sm font-semibold text-slate-500">
              / {vista.resumen.presidente.blancos} / {vista.resumen.presidente.nulos}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total dignidad: {vista.resumen.presidente.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Directores (Papeletas Válidas)</p>
          <p className="mt-1 text-2xl font-black text-emerald-700">
            {vista.resumen.directores.papeletas_validas}{' '}
            <span className="text-sm font-semibold text-slate-500">
              / {vista.resumen.directores.blancos} Bl. / {vista.resumen.directores.nulos} Nul.
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total marcas individuales: {vista.resumen.directores.total_marcas}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Resultado Presidencial</p>
          {vista.ganadores.presidente.estado === 'GANADOR_DEFINIDO' ? (
            <>
              <p className="mt-1 truncate text-base font-extrabold text-slate-900">
                {vista.ganadores.presidente.ganador.nombre_completo}
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-700">
                Lista {vista.ganadores.presidente.ganador.lista_numero} ·{' '}
                {vista.ganadores.presidente.ganador.votos} votos (
                {vista.ganadores.presidente.ganador.porcentaje_validos}%)
              </p>
            </>
          ) : vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION' ? (
            <p className="mt-1 text-sm font-bold text-amber-700">
              EMPATE entre {vista.ganadores.presidente.empatados.length} candidatos
            </p>
          ) : (
            <p className="mt-1 text-sm font-semibold text-slate-400">Sin votos registrados aún</p>
          )}
        </div>
      </div>

      {/* SECCIÓN 1: PRESIDENTE */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Trophy className="h-5 w-5 text-amber-500" />
            Escrutinio — Dignidad Presidente
          </h2>
          {vista.ganadores.presidente.estado === 'EMPATE_REQUIERE_DEFINICION' && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              Empate detectado en 1.er lugar (requiere desempate reglamentario)
            </span>
          )}
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="h-64 lg:col-span-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={presChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="votos" radius={[8, 8, 0, 0]}>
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
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Candidato</th>
                  <th className="py-2 px-2">Lista</th>
                  {!sedeFilter && !mesaFilter && (
                    <>
                      <th className="py-2 px-2 text-right">Quito</th>
                      <th className="py-2 px-2 text-right">El Valle</th>
                    </>
                  )}
                  <th className="py-2 px-2 text-right">Votos</th>
                  <th className="py-2 pl-2 text-right">% Válidos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {vista.presidentes.map((p, idx) => {
                  const vQ = quito?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const vV = valle?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
                  const isWinner = vista.ganadores.presidente.ganador?.id === p.id;
                  return (
                    <tr key={p.id} className={isWinner ? 'bg-emerald-50/70 font-semibold' : ''}>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-400">#{idx + 1}</span>
                          <span className="text-slate-900">{p.nombre_completo}</span>
                          {isWinner && (
                            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              GANADOR
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className="rounded px-2 py-0.5 text-xs font-bold text-white"
                          style={{ backgroundColor: p.color_hex }}
                        >
                          L{p.lista_numero} ({p.codigo_referencia})
                        </span>
                      </td>
                      {!sedeFilter && !mesaFilter && (
                        <>
                          <td className="py-2.5 px-2 text-right text-slate-600">{vQ}</td>
                          <td className="py-2.5 px-2 text-right text-slate-600">{vV}</td>
                        </>
                      )}
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900">{p.votos}</td>
                      <td className="py-2.5 pl-2 text-right text-slate-700">
                        {p.porcentaje_validos}%
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 text-slate-600">
                  <td colSpan={!sedeFilter && !mesaFilter ? 4 : 2} className="py-2 pr-3 font-medium">
                    Votos en Blanco (Presidente)
                  </td>
                  <td className="py-2 px-2 text-right font-bold">
                    {vista.resumen.presidente.blancos}
                  </td>
                  <td className="py-2 pl-2 text-right">—</td>
                </tr>
                <tr className="bg-slate-50 text-slate-600">
                  <td colSpan={!sedeFilter && !mesaFilter ? 4 : 2} className="py-2 pr-3 font-medium">
                    Votos Nulos (Presidente)
                  </td>
                  <td className="py-2 px-2 text-right font-bold">
                    {vista.resumen.presidente.nulos}
                  </td>
                  <td className="py-2 pl-2 text-right">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECCIÓN 2: DIRECTORES (8 ESCAÑOS) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Escrutinio — Dignidad Directores ({proceso.cupos_directores} Escaños)
            </h2>
            <p className="text-xs text-slate-500">
              Ordenados de mayor a menor votación individual acumulada (voto cruzado entre listas).
            </p>
          </div>
          {vista.ganadores.directores.estado === 'EMPATE_EN_CORTE_ESCANOS' && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              Empate en el corte del 8.º escaño ({vista.ganadores.directores.empatadosEnCorte.length}{' '}
              candidatos por {vista.ganadores.directores.cuposDisponiblesEnEmpate} cupo(s))
            </span>
          )}
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topDirChartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="votos" radius={[6, 6, 0, 0]}>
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
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-2">Pos.</th>
                <th className="py-2 px-2">Candidato</th>
                <th className="py-2 px-2">Lista / Cód.</th>
                {!sedeFilter && !mesaFilter && (
                  <>
                    <th className="py-2 px-2 text-right">Quito</th>
                    <th className="py-2 px-2 text-right">El Valle</th>
                  </>
                )}
                <th className="py-2 px-2 text-right">Votos</th>
                <th className="py-2 px-2 text-right">% Marcas</th>
                <th className="py-2 pl-2 text-right">Escaño</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vista.directores.map((d, idx) => {
                const vQ = quito?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                const vV = valle?.directores.find((x) => x.id === d.id)?.votos ?? 0;
                const isElecto = electosIds.has(d.id);
                const isEmpate = empateDirIds.has(d.id);
                return (
                  <tr
                    key={d.id}
                    className={
                      isElecto
                        ? 'bg-emerald-50/60'
                        : isEmpate
                          ? 'bg-amber-50/70'
                          : ''
                    }
                  >
                    <td className="py-2 pr-2 font-mono text-xs text-slate-500">#{idx + 1}</td>
                    <td className="py-2 px-2 font-semibold text-slate-900">{d.nombre_completo}</td>
                    <td className="py-2 px-2">
                      <span
                        className="rounded px-2 py-0.5 text-xs font-bold text-white"
                        style={{ backgroundColor: d.color_hex }}
                      >
                        L{d.lista_numero} · {d.codigo_referencia}
                      </span>
                    </td>
                    {!sedeFilter && !mesaFilter && (
                      <>
                        <td className="py-2 px-2 text-right text-slate-600">{vQ}</td>
                        <td className="py-2 px-2 text-right text-slate-600">{vV}</td>
                      </>
                    )}
                    <td className="py-2 px-2 text-right font-bold text-slate-900">{d.votos}</td>
                    <td className="py-2 px-2 text-right text-slate-600">{d.porcentaje_marcas}%</td>
                    <td className="py-2 pl-2 text-right">
                      {isElecto ? (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          ELECTO
                        </span>
                      ) : isEmpate ? (
                        <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          EMPATE
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECCIÓN 3: DESGLOSE POR LAS 8 MESAS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">
          Desglose de Escrutinio por Mesa (8 Mesas — Quito y El Valle)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-2">Sede</th>
                <th className="py-2 px-2">Mesa</th>
                <th className="py-2 px-2">Rango</th>
                <th className="py-2 px-2">Estado</th>
                <th className="py-2 px-2 text-right">Papeletas</th>
                <th className="py-2 px-2 text-right">Pres. Vál/Bl/Nul</th>
                <th className="py-2 px-2 text-right">Dir. Vál/Bl/Nul</th>
                <th className="py-2 pl-2 text-right">Marcas Dir.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {porMesa.map((m) => (
                <tr key={m.mesa_id}>
                  <td className="py-2.5 pr-2 font-semibold text-slate-900">{m.sede_nombre}</td>
                  <td className="py-2.5 px-2">{m.nombre}</td>
                  <td className="py-2.5 px-2 font-mono text-xs text-blue-700">{m.rango}</td>
                  <td className="py-2.5 px-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        m.estado === 'ABIERTA'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {m.estado}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-bold">{m.total_papeletas}</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">
                    {m.presidente.validos} / {m.presidente.blancos} / {m.presidente.nulos}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600">
                    {m.directores.validos_papeletas} / {m.directores.blancos} / {m.directores.nulos}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-semibold text-slate-800">
                    {m.directores.total_marcas}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-900 font-bold text-white">
                <td colSpan={4} className="py-2.5 px-3">
                  TOTAL CONSOLIDADO (8 MESAS)
                </td>
                <td className="py-2.5 px-2 text-right">
                  {consolidado.resumen.total_papeletas}
                </td>
                <td className="py-2.5 px-2 text-right">
                  {consolidado.resumen.presidente.validos} / {consolidado.resumen.presidente.blancos}{' '}
                  / {consolidado.resumen.presidente.nulos}
                </td>
                <td className="py-2.5 px-2 text-right">
                  {consolidado.resumen.directores.papeletas_validas} /{' '}
                  {consolidado.resumen.directores.blancos} / {consolidado.resumen.directores.nulos}
                </td>
                <td className="py-2.5 pl-2 pr-3 text-right">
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
