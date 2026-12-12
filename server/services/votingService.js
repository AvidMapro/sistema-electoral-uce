import crypto from 'node:crypto';
import { validateBallotPayload } from './ballotRulesService.js';
import { evaluateProcessSchedule } from './resultsService.js';

export class ElectoralError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'ElectoralError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

function generateReceiptCode() {
  const hex = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `UCE-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

/**
 * Registra el voto secreto y la marca de participación del votante
 * dentro de UNA SOLA TRANSACCIÓN ACID.
 *
 * Garantía de secreto:
 *  - `votos_anonimos` y `voto_directores_anonimos` NO contienen votante_id,
 *    cédula, código de comprobante ni marca temporal de alta precisión.
 *  - `participacion_comprobantes` solo registra que el votante ejerció su derecho.
 */
export function castSecretVote(db, votanteId, payload, now = new Date()) {
  return db.transaction(() => {
    const votante = db.get(
      `SELECT pv.*, m.nombre AS mesa_nombre, m.numero AS mesa_numero,
              m.letra_inicio, m.letra_fin, m.estado AS mesa_estado,
              s.nombre AS sede_nombre, s.codigo AS sede_codigo
       FROM padron_votantes pv
       JOIN mesas m ON m.id = pv.mesa_id
       JOIN sedes s ON s.id = pv.sede_id
       WHERE pv.id = ?`,
      [votanteId]
    );

    if (!votante) {
      throw new ElectoralError('El votante no se encuentra registrado en el padrón.', 404);
    }

    if (!votante.habilitado) {
      throw new ElectoralError('Su registro en el padrón se encuentra inhabilitado para votar.', 403);
    }

    const proceso = db.get('SELECT * FROM procesos_electorales WHERE id = ?', [votante.proceso_id]);
    const schedule = evaluateProcessSchedule(proceso, now);
    if (!schedule.open) {
      throw new ElectoralError(schedule.reason, 403);
    }

    if (votante.mesa_estado !== 'ABIERTA') {
      throw new ElectoralError(
        `Su mesa asignada (${votante.sede_nombre} - ${votante.mesa_nombre}) se encuentra cerrada.`,
        403
      );
    }

    const existingReceipt = db.get(
      'SELECT id FROM participacion_comprobantes WHERE proceso_id = ? AND votante_id = ?',
      [votante.proceso_id, votante.id]
    );
    if (votante.ha_votado === 1 || existingReceipt) {
      throw new ElectoralError(
        'Su voto ya fue registrado anteriormente. Regla electoral: un votante, un voto.',
        409
      );
    }

    // Cargar candidatos válidos del proceso
    const candidatos = db.all(
      `SELECT c.id, c.dignidad, c.lista_id
       FROM candidatos c
       JOIN listas l ON l.id = c.lista_id
       WHERE l.proceso_id = ?`,
      [votante.proceso_id]
    );
    const candidatosMap = new Map(candidatos.map((c) => [c.id, c]));

    const validation = validateBallotPayload(payload, {
      candidatosMap,
      cuposDirectores: proceso.cupos_directores,
      permiteVotoParcialDirectores: proceso.permite_voto_parcial_directores === 1,
    });

    if (!validation.valid) {
      throw new ElectoralError(validation.errors[0], 400, validation.errors);
    }

    const { tipoPresidente, candidatoPresidenteId, tipoDirectores, candidatoDirectorIds } =
      validation.normalized;

    // 1. Insertar voto en urna anónima (SIN identidad del votante)
    const votoRes = db.run(
      `INSERT INTO votos_anonimos
       (proceso_id, mesa_id, tipo_presidente, candidato_presidente_id, tipo_directores, origen)
       VALUES (?, ?, ?, ?, ?, 'VOTO_DIRECTO')`,
      [
        votante.proceso_id,
        votante.mesa_id,
        tipoPresidente,
        candidatoPresidenteId,
        tipoDirectores,
      ]
    );
    const votoId = votoRes.lastInsertRowid;

    // 2. Insertar marcas de directores (voto cruzado, sin duplicados)
    for (const dirId of candidatoDirectorIds) {
      db.run(
        `INSERT INTO voto_directores_anonimos (voto_id, candidato_id) VALUES (?, ?)`,
        [votoId, dirId]
      );
    }

    // 3. Registrar participación única y emitir comprobante (separado de votos_anonimos)
    const codigoComprobante = generateReceiptCode();
    const emitidoFecha = now.toISOString().slice(0, 10);

    db.run(
      `INSERT INTO participacion_comprobantes
       (proceso_id, votante_id, mesa_id, codigo_comprobante, emitido_fecha)
       VALUES (?, ?, ?, ?, ?)`,
      [votante.proceso_id, votante.id, votante.mesa_id, codigoComprobante, emitidoFecha]
    );

    db.run('UPDATE padron_votantes SET ha_votado = 1 WHERE id = ?', [votante.id]);

    return {
      codigo_comprobante: codigoComprobante,
      emitido_fecha: emitidoFecha,
      proceso_nombre: proceso.nombre,
      sede_nombre: votante.sede_nombre,
      mesa_nombre: votante.mesa_nombre,
      rango_mesa: `${votante.letra_inicio}–${votante.letra_fin}`,
      votante_nombre: `${votante.nombres} ${votante.apellidos}`,
      votante_cedula: votante.cedula,
      aviso_secreto:
        'Este comprobante certifica únicamente su participación electoral y no contiene vínculo alguno con las preferencias emitidas.',
    };
  });
}

/**
 * Ejecuta una simulación determinística completa en las 8 mesas (4 Quito + 4 El Valle)
 * incluyendo voto cruzado entre listas, blancos y nulos, y devuelve el control independiente
 * esperado para verificar cuadratura exacta (T23 / hallazgo O01).
 */
export function runEightMesaSimulation(db, procesoId, { clearPrevious = true, actor = 'admin' } = {}) {
  const mesas = db.all(
    `SELECT m.*, s.codigo AS sede_codigo, s.nombre AS sede_nombre
     FROM mesas m
     JOIN sedes s ON s.id = m.sede_id
     WHERE s.proceso_id = ?
     ORDER BY s.id ASC, m.numero ASC`,
    [procesoId]
  );

  const presidentes = db.all(
    `SELECT c.id, c.codigo_referencia, l.numero AS lista_numero
     FROM candidatos c JOIN listas l ON l.id = c.lista_id
     WHERE l.proceso_id = ? AND c.dignidad = 'PRESIDENTE'
     ORDER BY l.numero ASC`,
    [procesoId]
  );

  const directores = db.all(
    `SELECT c.id, c.codigo_referencia, c.orden, l.numero AS lista_numero
     FROM candidatos c JOIN listas l ON l.id = c.lista_id
     WHERE l.proceso_id = ? AND c.dignidad = 'DIRECTOR'
     ORDER BY l.numero ASC, c.orden ASC`,
    [procesoId]
  );

  if (mesas.length === 0 || presidentes.length === 0 || directores.length < 8) {
    throw new ElectoralError(
      'No hay suficientes mesas, presidentes o directores (mínimo 8) para ejecutar la simulación.',
      400
    );
  }

  // PRNG determinístico (LCG) para reproducibilidad exacta en demostración y pruebas
  let seed = 20261212;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Control independiente en memoria (para auditar contra SQL)
  const expected = {
    totalPapeletas: 0,
    porMesa: {},
    presidente: { validos: 0, blancos: 0, nulos: 0, porCandidato: {} },
    directores: { validosPapeletas: 0, blancos: 0, nulos: 0, totalMarcas: 0, porCandidato: {} },
  };

  const votosPorMesa = 20; // 8 mesas x 20 = 160 papeletas simuladas

  db.transaction(() => {
    if (clearPrevious) {
      db.run(
        `DELETE FROM votos_anonimos WHERE proceso_id = ? AND origen = 'SIMULACION'`,
        [procesoId]
      );
    }

    for (let mIdx = 0; mIdx < mesas.length; mIdx++) {
      const mesa = mesas[mIdx];
      expected.porMesa[mesa.id] = 0;

      for (let i = 0; i < votosPorMesa; i++) {
        // Distribución realista: 85% válidos, 10% blanco, 5% nulo (independiente por dignidad)
        let tipoPresidente = 'VALIDO';
        let presId = null;
        if (i === 17 || i === 18) {
          tipoPresidente = 'BLANCO';
          expected.presidente.blancos += 1;
        } else if (i === 19) {
          tipoPresidente = 'NULO';
          expected.presidente.nulos += 1;
        } else {
          // Ponderación leve para evitar empates accidentales y mostrar contraste entre Quito y El Valle
          const r = nextRand();
          const pIdx =
            mesa.sede_codigo === 'QUITO'
              ? r < 0.36
                ? 0
                : r < 0.66
                  ? 1
                  : r < 0.86
                    ? 2
                    : 3
              : r < 0.28
                ? 0
                : r < 0.64
                  ? 1
                  : r < 0.84
                    ? 2
                    : 3;
          const chosenPres = presidentes[pIdx % presidentes.length];
          presId = chosenPres.id;
          expected.presidente.validos += 1;
          expected.presidente.porCandidato[presId] =
            (expected.presidente.porCandidato[presId] || 0) + 1;
        }

        let tipoDirectores = 'VALIDO';
        const chosenDirs = [];
        if (i === 18) {
          tipoDirectores = 'BLANCO';
          expected.directores.blancos += 1;
        } else if (i === 19) {
          tipoDirectores = 'NULO';
          expected.directores.nulos += 1;
        } else {
          // Voto cruzado real: selecciona exactamente 8 directores distintos entre todas las listas
          const pool = [...directores];
          // Sesgo controlado hacia ciertos perfiles para que el ranking de 8 escaños sea nítido
          const weightedPick = () => {
            const r = nextRand();
            const biasIdx = Math.floor(Math.pow(r, 1.35) * pool.length);
            return pool.splice(biasIdx, 1)[0];
          };
          for (let k = 0; k < 8; k++) {
            const d = weightedPick();
            chosenDirs.push(d.id);
            expected.directores.porCandidato[d.id] =
              (expected.directores.porCandidato[d.id] || 0) + 1;
          }
          expected.directores.validosPapeletas += 1;
          expected.directores.totalMarcas += chosenDirs.length;
        }

        const votoRes = db.run(
          `INSERT INTO votos_anonimos
           (proceso_id, mesa_id, tipo_presidente, candidato_presidente_id, tipo_directores, origen)
           VALUES (?, ?, ?, ?, ?, 'SIMULACION')`,
          [procesoId, mesa.id, tipoPresidente, presId, tipoDirectores]
        );
        for (const dId of chosenDirs) {
          db.run(
            'INSERT INTO voto_directores_anonimos (voto_id, candidato_id) VALUES (?, ?)',
            [votoRes.lastInsertRowid, dId]
          );
        }

        expected.totalPapeletas += 1;
        expected.porMesa[mesa.id] += 1;
      }
    }

    db.run(
      `INSERT INTO auditoria_eventos (proceso_id, actor, accion, detalle)
       VALUES (?, ?, 'SIMULACION_8_MESAS', ?)`,
      [
        procesoId,
        actor,
        `Simulación controlada ejecutada en ${mesas.length} mesas (${expected.totalPapeletas} papeletas con voto cruzado, blancos y nulos).`,
      ]
    );
  });

  return {
    mesasSimuladas: mesas.length,
    papeletasGeneradas: expected.totalPapeletas,
    controlIndependiente: expected,
  };
}
