import { evaluateWinners } from './ballotRulesService.js';

/**
 * Obtiene el proceso electoral activo.
 */
export function getActiveProceso(db) {
  return (
    db.get('SELECT * FROM procesos_electorales WHERE activo = 1 ORDER BY id DESC LIMIT 1') ||
    db.get('SELECT * FROM procesos_electorales ORDER BY id DESC LIMIT 1')
  );
}

/**
 * Evalúa si un proceso está dentro de su ventana de horario vigente.
 */
export function evaluateProcessSchedule(proceso, now = new Date()) {
  if (!proceso) {
    return { open: false, reason: 'No existe un proceso electoral configurado.' };
  }
  if (proceso.estado === 'CONFIGURACION') {
    return { open: false, reason: 'El proceso electoral aún se encuentra en configuración.' };
  }
  if (proceso.estado === 'CERRADO') {
    return { open: false, reason: 'El proceso electoral ha finalizado y se encuentra cerrado.' };
  }
  const inicio = new Date(proceso.fecha_inicio);
  const fin = new Date(proceso.fecha_fin);
  if (now < inicio) {
    return {
      open: false,
      reason: `La votación aún no inicia. Horario programado desde ${inicio.toLocaleString('es-EC')}.`,
    };
  }
  if (now > fin) {
    return {
      open: false,
      reason: `El horario de votación venció el ${fin.toLocaleString('es-EC')}.`,
    };
  }
  return { open: true, reason: null };
}

/**
 * Calcula los resultados por mesa, por sede y consolidado general (8 mesas),
 * con totales independientes de Presidente y Directores, blancos, nulos,
 * porcentajes y detección de ganadores/empates.
 */
export function computeResults(db, procesoId, filters = {}) {
  const proceso = db.get('SELECT * FROM procesos_electorales WHERE id = ?', [procesoId]);
  if (!proceso) return null;

  const sedes = db.all('SELECT * FROM sedes WHERE proceso_id = ? ORDER BY id ASC', [procesoId]);
  const mesas = db.all(
    `SELECT m.*, s.codigo AS sede_codigo, s.nombre AS sede_nombre
     FROM mesas m
     JOIN sedes s ON s.id = m.sede_id
     WHERE s.proceso_id = ?
     ORDER BY s.id ASC, m.numero ASC`,
    [procesoId]
  );

  const candidatos = db.all(
    `SELECT c.id, c.lista_id, c.dignidad, c.codigo_referencia, c.orden,
            c.nombres, c.apellidos, c.cargo_etiqueta, c.foto_url,
            l.numero AS lista_numero, l.nombre AS lista_nombre, l.siglas AS lista_siglas, l.color_hex
     FROM candidatos c
     JOIN listas l ON l.id = c.lista_id
     WHERE l.proceso_id = ?
     ORDER BY l.numero ASC, c.dignidad DESC, c.orden ASC`,
    [procesoId]
  );

  // Filtro opcional por sede o mesa
  let targetMesaIds = mesas.map((m) => m.id);
  if (filters.mesaId) {
    targetMesaIds = targetMesaIds.filter((id) => id === Number(filters.mesaId));
  } else if (filters.sedeId) {
    targetMesaIds = mesas.filter((m) => m.sede_id === Number(filters.sedeId)).map((m) => m.id);
  }

  const mesaSet = new Set(targetMesaIds);

  // Todos los votos anónimos del proceso
  const votos = db.all(
    `SELECT id, mesa_id, tipo_presidente, candidato_presidente_id, tipo_directores
     FROM votos_anonimos
     WHERE proceso_id = ?`,
    [procesoId]
  );

  const marcasDirectores = db.all(
    `SELECT vda.voto_id, vda.candidato_id, va.mesa_id
     FROM voto_directores_anonimos vda
     JOIN votos_anonimos va ON va.id = vda.voto_id
     WHERE va.proceso_id = ?`,
    [procesoId]
  );

  // Participación del padrón por mesa
  const padronStats = db.all(
    `SELECT mesa_id,
            COUNT(*) AS empadronados,
            SUM(CASE WHEN habilitado = 1 THEN 1 ELSE 0 END) AS habilitados,
            SUM(CASE WHEN ha_votado = 1 THEN 1 ELSE 0 END) AS votaron_padron
     FROM padron_votantes
     WHERE proceso_id = ?
     GROUP BY mesa_id`,
    [procesoId]
  );
  const padronByMesa = new Map(padronStats.map((r) => [r.mesa_id, r]));

  // Inicializar estructuras por mesa
  const byMesaMap = new Map();
  for (const m of mesas) {
    const ps = padronByMesa.get(m.id) || { empadronados: 0, habilitados: 0, votaron_padron: 0 };
    byMesaMap.set(m.id, {
      mesa_id: m.id,
      sede_id: m.sede_id,
      sede_codigo: m.sede_codigo,
      sede_nombre: m.sede_nombre,
      numero: m.numero,
      nombre: m.nombre,
      rango: `${m.letra_inicio}–${m.letra_fin}`,
      estado: m.estado,
      empadronados: Number(ps.empadronados || 0),
      habilitados: Number(ps.habilitados || 0),
      votaron_padron: Number(ps.votaron_padron || 0),
      total_papeletas: 0,
      presidente: { validos: 0, blancos: 0, nulos: 0, porCandidato: {} },
      directores: { validos_papeletas: 0, blancos: 0, nulos: 0, total_marcas: 0, porCandidato: {} },
    });
  }

  // Acumular papeletas
  for (const v of votos) {
    const mb = byMesaMap.get(v.mesa_id);
    if (!mb) continue;
    mb.total_papeletas += 1;

    if (v.tipo_presidente === 'VALIDO' && v.candidato_presidente_id) {
      mb.presidente.validos += 1;
      mb.presidente.porCandidato[v.candidato_presidente_id] =
        (mb.presidente.porCandidato[v.candidato_presidente_id] || 0) + 1;
    } else if (v.tipo_presidente === 'BLANCO') {
      mb.presidente.blancos += 1;
    } else {
      mb.presidente.nulos += 1;
    }

    if (v.tipo_directores === 'VALIDO') {
      mb.directores.validos_papeletas += 1;
    } else if (v.tipo_directores === 'BLANCO') {
      mb.directores.blancos += 1;
    } else {
      mb.directores.nulos += 1;
    }
  }

  for (const md of marcasDirectores) {
    const mb = byMesaMap.get(md.mesa_id);
    if (!mb) continue;
    mb.directores.total_marcas += 1;
    mb.directores.porCandidato[md.candidato_id] =
      (mb.directores.porCandidato[md.candidato_id] || 0) + 1;
  }

  // Función auxiliar para consolidar un conjunto de mesas
  function aggregateForMesaIds(idsSet) {
    const presCounts = new Map();
    const dirCounts = new Map();
    let totalPapeletas = 0;
    let presValidos = 0;
    let presBlancos = 0;
    let presNulos = 0;
    let dirPapeletasValidas = 0;
    let dirBlancos = 0;
    let dirNulos = 0;
    let dirTotalMarcas = 0;
    let totalHabilitados = 0;
    let totalVotaronPadron = 0;

    for (const [mesaId, mb] of byMesaMap.entries()) {
      if (!idsSet.has(mesaId)) continue;
      totalPapeletas += mb.total_papeletas;
      presValidos += mb.presidente.validos;
      presBlancos += mb.presidente.blancos;
      presNulos += mb.presidente.nulos;
      dirPapeletasValidas += mb.directores.validos_papeletas;
      dirBlancos += mb.directores.blancos;
      dirNulos += mb.directores.nulos;
      dirTotalMarcas += mb.directores.total_marcas;
      totalHabilitados += mb.habilitados;
      totalVotaronPadron += mb.votaron_padron;

      for (const [cid, count] of Object.entries(mb.presidente.porCandidato)) {
        const key = Number(cid);
        presCounts.set(key, (presCounts.get(key) || 0) + count);
      }
      for (const [cid, count] of Object.entries(mb.directores.porCandidato)) {
        const key = Number(cid);
        dirCounts.set(key, (dirCounts.get(key) || 0) + count);
      }
    }

    const presidentes = candidatos
      .filter((c) => c.dignidad === 'PRESIDENTE')
      .map((c) => {
        const count = presCounts.get(c.id) || 0;
        const pctValidos = presValidos > 0 ? Number(((count / presValidos) * 100).toFixed(2)) : 0;
        const pctTotal = totalPapeletas > 0 ? Number(((count / totalPapeletas) * 100).toFixed(2)) : 0;
        return {
          ...c,
          nombre_completo: `${c.nombres} ${c.apellidos}`,
          votos: count,
          porcentaje_validos: pctValidos,
          porcentaje_total: pctTotal,
        };
      })
      .sort((a, b) => b.votos - a.votos || a.lista_numero - b.lista_numero);

    const directores = candidatos
      .filter((c) => c.dignidad === 'DIRECTOR')
      .map((c) => {
        const count = dirCounts.get(c.id) || 0;
        const pctMarcas = dirTotalMarcas > 0 ? Number(((count / dirTotalMarcas) * 100).toFixed(2)) : 0;
        const pctPapeletas =
          dirPapeletasValidas > 0 ? Number(((count / dirPapeletasValidas) * 100).toFixed(2)) : 0;
        return {
          ...c,
          nombre_completo: `${c.nombres} ${c.apellidos}`,
          votos: count,
          porcentaje_marcas: pctMarcas,
          porcentaje_papeletas_validas: pctPapeletas,
        };
      })
      .sort((a, b) => b.votos - a.votos || a.lista_numero - b.lista_numero || a.orden - b.orden);

    const ganadores = evaluateWinners(presidentes, directores, proceso.cupos_directores);

    return {
      resumen: {
        total_papeletas: totalPapeletas,
        total_habilitados: totalHabilitados,
        total_votaron_padron: totalVotaronPadron,
        porcentaje_participacion:
          totalHabilitados > 0 ? Number(((totalPapeletas / totalHabilitados) * 100).toFixed(2)) : 0,
        presidente: {
          validos: presValidos,
          blancos: presBlancos,
          nulos: presNulos,
          total: presValidos + presBlancos + presNulos,
        },
        directores: {
          papeletas_validas: dirPapeletasValidas,
          blancos: dirBlancos,
          nulos: dirNulos,
          total_papeletas: dirPapeletasValidas + dirBlancos + dirNulos,
          total_marcas: dirTotalMarcas,
        },
      },
      presidentes,
      directores,
      ganadores,
    };
  }

  const vistaActual = aggregateForMesaIds(mesaSet);
  const consolidadoGeneral = aggregateForMesaIds(new Set(mesas.map((m) => m.id)));

  const porSede = sedes.map((s) => {
    const sedeMesaIds = new Set(mesas.filter((m) => m.sede_id === s.id).map((m) => m.id));
    return {
      sede_id: s.id,
      codigo: s.codigo,
      nombre: s.nombre,
      ciudad: s.ciudad,
      ...aggregateForMesaIds(sedeMesaIds),
    };
  });

  const porMesa = mesas.map((m) => {
    const mb = byMesaMap.get(m.id);
    return {
      ...mb,
      detalle: aggregateForMesaIds(new Set([m.id])),
    };
  });

  // Verificación de cuadratura: suma de las 8 mesas == consolidado general
  const sumaMesasPapeletas = porMesa.reduce((acc, m) => acc + m.total_papeletas, 0);
  const sumaSedesPapeletas = porSede.reduce((acc, s) => acc + s.resumen.total_papeletas, 0);

  return {
    proceso: {
      id: proceso.id,
      nombre: proceso.nombre,
      estado: proceso.estado,
      fecha_inicio: proceso.fecha_inicio,
      fecha_fin: proceso.fecha_fin,
      cupos_directores: proceso.cupos_directores,
      etiqueta_oficial:
        proceso.estado === 'CERRADO'
          ? 'RESULTADOS OFICIALES — PROCESO CERRADO'
          : 'RESULTADOS PRELIMINARES — PROCESO EN CURSO',
    },
    filtro: {
      sedeId: filters.sedeId ? Number(filters.sedeId) : null,
      mesaId: filters.mesaId ? Number(filters.mesaId) : null,
    },
    cuadratura: {
      total_mesas: mesas.length,
      suma_mesas_papeletas: sumaMesasPapeletas,
      suma_sedes_papeletas: sumaSedesPapeletas,
      consolidado_papeletas: consolidadoGeneral.resumen.total_papeletas,
      cuadra_exacto:
        sumaMesasPapeletas === consolidadoGeneral.resumen.total_papeletas &&
        sumaSedesPapeletas === consolidadoGeneral.resumen.total_papeletas,
    },
    vista: vistaActual,
    consolidado: consolidadoGeneral,
    porSede,
    porMesa,
  };
}

/**
 * Genera exportación CSV con BOM UTF-8 (compatible con Excel en Windows y macOS).
 */
export function buildResultsCsv(report) {
  const lines = [];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  lines.push([esc('Reporte Electoral'), esc(report.proceso.nombre)].join(','));
  lines.push([esc('Estado'), esc(report.proceso.etiqueta_oficial)].join(','));
  lines.push([esc('Total Papeletas Consolidado'), esc(report.consolidado.resumen.total_papeletas)].join(','));
  lines.push('');

  lines.push([esc('SECCIÓN 1: PRESIDENTE (CONSOLIDADO 8 MESAS)')].join(','));
  lines.push(
    [
      'Lista',
      'Código',
      'Candidato',
      'Sede Quito',
      'Sede El Valle',
      'Total General',
      '% Válidos',
    ]
      .map(esc)
      .join(',')
  );

  const quito = report.porSede.find((s) => s.codigo === 'QUITO');
  const valle = report.porSede.find((s) => s.codigo === 'EL_VALLE');

  for (const p of report.consolidado.presidentes) {
    const vQuito = quito?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
    const vValle = valle?.presidentes.find((x) => x.id === p.id)?.votos ?? 0;
    lines.push(
      [
        `Lista ${p.lista_numero} (${p.lista_siglas})`,
        p.codigo_referencia,
        p.nombre_completo,
        vQuito,
        vValle,
        p.votos,
        `${p.porcentaje_validos}%`,
      ]
        .map(esc)
        .join(',')
    );
  }
  lines.push(
    [
      '—',
      'BLANCO',
      'Votos en Blanco (Presidente)',
      quito?.resumen.presidente.blancos ?? 0,
      valle?.resumen.presidente.blancos ?? 0,
      report.consolidado.resumen.presidente.blancos,
      '—',
    ]
      .map(esc)
      .join(',')
  );
  lines.push(
    [
      '—',
      'NULO',
      'Votos Nulos (Presidente)',
      quito?.resumen.presidente.nulos ?? 0,
      valle?.resumen.presidente.nulos ?? 0,
      report.consolidado.resumen.presidente.nulos,
      '—',
    ]
      .map(esc)
      .join(',')
  );

  lines.push('');
  lines.push([esc('SECCIÓN 2: DIRECTORES — 8 ESCAÑOS (CONSOLIDADO 8 MESAS)')].join(','));
  lines.push(
    [
      'Posición',
      'Lista',
      'Código',
      'Candidato',
      'Sede Quito',
      'Sede El Valle',
      'Total General',
      '% Marcas',
      'Estado Escaño',
    ]
      .map(esc)
      .join(',')
  );

  const electoIds = new Set(report.consolidado.ganadores.directores.electos.map((d) => d.id));
  const empateIds = new Set(report.consolidado.ganadores.directores.empatadosEnCorte.map((d) => d.id));

  report.consolidado.directores.forEach((d, idx) => {
    const vQuito = quito?.directores.find((x) => x.id === d.id)?.votos ?? 0;
    const vValle = valle?.directores.find((x) => x.id === d.id)?.votos ?? 0;
    const estado = electoIds.has(d.id)
      ? 'ELECTO'
      : empateIds.has(d.id)
        ? 'EMPATE EN CORTE'
        : 'NO ELECTO';
    lines.push(
      [
        idx + 1,
        `Lista ${d.lista_numero} (${d.lista_siglas})`,
        d.codigo_referencia,
        d.nombre_completo,
        vQuito,
        vValle,
        d.votos,
        `${d.porcentaje_marcas}%`,
        estado,
      ]
        .map(esc)
        .join(',')
    );
  });

  lines.push('');
  lines.push([esc('SECCIÓN 3: DESGLOSE POR MESA (8 MESAS)')].join(','));
  lines.push(
    [
      'Sede',
      'Mesa',
      'Rango Apellidos',
      'Estado',
      'Papeletas',
      'Pres. Válidos',
      'Pres. Blancos',
      'Pres. Nulos',
      'Dir. Válidas',
      'Dir. Blancos',
      'Dir. Nulos',
      'Total Marcas Dir.',
    ]
      .map(esc)
      .join(',')
  );

  for (const m of report.porMesa) {
    lines.push(
      [
        m.sede_nombre,
        m.nombre,
        m.rango,
        m.estado,
        m.total_papeletas,
        m.presidente.validos,
        m.presidente.blancos,
        m.presidente.nulos,
        m.directores.validos_papeletas,
        m.directores.blancos,
        m.directores.nulos,
        m.directores.total_marcas,
      ]
        .map(esc)
        .join(',')
    );
  }

  return '\uFEFF' + lines.join('\r\n');
}
