/**
 * Motor de validación de papeletas (P-Specs) y cálculo de escrutinio consolidado.
 * Implementa las reglas electorales acordadas:
 *  - R01: 1 Presidente y 8 Directores, permitiendo voto cruzado entre listas.
 *  - D02: Directores exige exactamente N cupos (8) sin repetidos (o Blanco/Nulo).
 *  - D03: Blancos y Nulos evaluados de forma independiente por dignidad.
 *  - D04: Ganador presidencial por mayoría simple y 8 escaños de directores por mayor
 *         votación individual consolidada, con detección explícita de empates.
 */

export function validateBallotPayload(payload, context) {
  const {
    candidatosMap,
    cuposDirectores = 8,
    permiteVotoParcialDirectores = false,
  } = context;

  const errors = [];

  // 1. Validación Dignidad Presidente
  const presInput = payload?.presidente || {};
  const tipoPresidente = String(presInput.tipo || '').toUpperCase();
  let candidatoPresidenteId = null;

  if (!['VALIDO', 'BLANCO', 'NULO'].includes(tipoPresidente)) {
    errors.push('Debe seleccionar una opción válida para Presidente (Candidato, Blanco o Nulo).');
  } else if (tipoPresidente === 'VALIDO') {
    const ids = Array.isArray(presInput.candidatoIds)
      ? presInput.candidatoIds
      : presInput.candidatoId != null
        ? [presInput.candidatoId]
        : [];

    if (ids.length === 0) {
      errors.push('Para voto válido de Presidente debe elegir un candidato.');
    } else if (ids.length > 1) {
      // Regla explícita de la transcripción: escoger 2+ presidentes anula la dignidad
      errors.push(
        'No está permitido seleccionar más de un Presidente. Elija un solo candidato o marque Voto Nulo.'
      );
    } else {
      const cid = Number(ids[0]);
      const cand = candidatosMap.get(cid);
      if (!cand || cand.dignidad !== 'PRESIDENTE') {
        errors.push('El candidato seleccionado para Presidente no pertenece a la dignidad vigente.');
      } else {
        candidatoPresidenteId = cid;
      }
    }
  } else {
    // BLANCO o NULO no deben asignar voto a ningún candidato
    candidatoPresidenteId = null;
  }

  // 2. Validación Dignidad Directores (voto cruzado entre listas)
  const dirInput = payload?.directores || {};
  const tipoDirectores = String(dirInput.tipo || '').toUpperCase();
  let candidatoDirectorIds = [];

  if (!['VALIDO', 'BLANCO', 'NULO'].includes(tipoDirectores)) {
    errors.push('Debe seleccionar una opción válida para Directores (8 candidatos, Blanco o Nulo).');
  } else if (tipoDirectores === 'VALIDO') {
    const rawIds = Array.isArray(dirInput.candidatoIds) ? dirInput.candidatoIds : [];
    const parsedIds = rawIds.map((x) => Number(x)).filter((x) => Number.isInteger(x) && x > 0);
    const uniqueIds = [...new Set(parsedIds)];

    if (uniqueIds.length !== rawIds.length) {
      errors.push('No se puede seleccionar al mismo candidato a Director más de una vez.');
    }

    if (uniqueIds.length > cuposDirectores) {
      errors.push(
        `Se excedió el máximo permitido de ${cuposDirectores} directores (seleccionados: ${uniqueIds.length}).`
      );
    } else if (!permiteVotoParcialDirectores && uniqueIds.length !== cuposDirectores) {
      errors.push(
        `Debe seleccionar exactamente ${cuposDirectores} directores (actualmente: ${uniqueIds.length}), o elegir Voto en Blanco / Voto Nulo.`
      );
    } else if (permiteVotoParcialDirectores && uniqueIds.length === 0) {
      errors.push('Debe seleccionar al menos 1 director o elegir Voto en Blanco.');
    }

    for (const cid of uniqueIds) {
      const cand = candidatosMap.get(cid);
      if (!cand || cand.dignidad !== 'DIRECTOR') {
        errors.push(`El candidato #${cid} no corresponde a la dignidad de Director en el proceso activo.`);
        break;
      }
    }

    candidatoDirectorIds = uniqueIds;
  } else {
    candidatoDirectorIds = [];
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      tipoPresidente,
      candidatoPresidenteId,
      tipoDirectores,
      candidatoDirectorIds,
    },
  };
}

/**
 * Calcula clasificación de ganadores y detección explícita de empates (D04).
 */
export function evaluateWinners(presidentesRanking, directoresRanking, cuposDirectores = 8) {
  // Presidente: mayoría simple
  const sortedPres = [...presidentesRanking].sort(
    (a, b) => b.votos - a.votos || a.lista_numero - b.lista_numero || a.id - b.id
  );
  let presidenteResultado = {
    estado: 'SIN_VOTOS',
    ganador: null,
    empatados: [],
  };

  if (sortedPres.length > 0 && sortedPres[0].votos > 0) {
    const maxVotos = sortedPres[0].votos;
    const tied = sortedPres.filter((p) => p.votos === maxVotos);
    if (tied.length === 1) {
      presidenteResultado = {
        estado: 'GANADOR_DEFINIDO',
        ganador: tied[0],
        empatados: [],
      };
    } else {
      presidenteResultado = {
        estado: 'EMPATE_REQUIERE_DEFINICION',
        ganador: null,
        empatados: tied,
      };
    }
  }

  // Directores: top N escaños por votación individual consolidada
  const sortedDirs = [...directoresRanking].sort(
    (a, b) => b.votos - a.votos || a.lista_numero - b.lista_numero || a.orden - b.orden || a.id - b.id
  );
  const conVotos = sortedDirs.filter((d) => d.votos > 0);
  let directoresResultado = {
    estado: 'SIN_VOTOS',
    electos: [],
    empatadosEnCorte: [],
    cuposDisponiblesEnEmpate: 0,
  };

  if (conVotos.length > 0) {
    if (conVotos.length <= cuposDirectores) {
      directoresResultado = {
        estado: 'ESCANOS_DEFINIDOS',
        electos: conVotos,
        empatadosEnCorte: [],
        cuposDisponiblesEnEmpate: 0,
      };
    } else {
      const cutoffVotes = conVotos[cuposDirectores - 1].votos;
      const nextVotes = conVotos[cuposDirectores].votos;

      if (cutoffVotes > nextVotes) {
        directoresResultado = {
          estado: 'ESCANOS_DEFINIDOS',
          electos: conVotos.slice(0, cuposDirectores),
          empatadosEnCorte: [],
          cuposDisponiblesEnEmpate: 0,
        };
      } else {
        const seguros = conVotos.filter((d) => d.votos > cutoffVotes);
        const empatados = conVotos.filter((d) => d.votos === cutoffVotes);
        directoresResultado = {
          estado: 'EMPATE_EN_CORTE_ESCANOS',
          electos: seguros,
          empatadosEnCorte: empatados,
          cuposDisponiblesEnEmpate: cuposDirectores - seguros.length,
        };
      }
    }
  }

  return {
    presidente: presidenteResultado,
    directores: directoresResultado,
  };
}
