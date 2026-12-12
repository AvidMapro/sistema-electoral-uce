import express from 'express';
import { attachOptionalUser } from '../middleware/auth.js';
import { getActiveProceso, evaluateProcessSchedule } from '../services/resultsService.js';
import { findMesaForApellido, normalizeInitialLetter } from '../services/alphabetService.js';

export function createPublicRouter(db) {
  const router = express.Router();

  router.get('/proceso/activo', (_req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) {
      return res.status(404).json({ error: 'No existe proceso electoral configurado.' });
    }
    const schedule = evaluateProcessSchedule(proceso);
    const stats = db.get(
      `SELECT
        (SELECT COUNT(*) FROM sedes WHERE proceso_id = ?) AS total_sedes,
        (SELECT COUNT(*) FROM mesas m JOIN sedes s ON s.id = m.sede_id WHERE s.proceso_id = ?) AS total_mesas,
        (SELECT COUNT(*) FROM listas WHERE proceso_id = ?) AS total_listas,
        (SELECT COUNT(*) FROM candidatos c JOIN listas l ON l.id = c.lista_id WHERE l.proceso_id = ?) AS total_candidatos,
        (SELECT COUNT(*) FROM padron_votantes WHERE proceso_id = ? AND habilitado = 1) AS total_habilitados,
        (SELECT COUNT(*) FROM padron_votantes WHERE proceso_id = ? AND ha_votado = 1) AS total_votaron_padron,
        (SELECT COUNT(*) FROM votos_anonimos WHERE proceso_id = ?) AS total_papeletas`,
      [proceso.id, proceso.id, proceso.id, proceso.id, proceso.id, proceso.id, proceso.id]
    );

    res.json({
      proceso: {
        ...proceso,
        permite_voto_parcial_directores: proceso.permite_voto_parcial_directores === 1,
        horario_abierto: schedule.open,
        motivo_cierre: schedule.reason,
      },
      estadisticas: stats,
    });
  });

  router.get('/presentacion/candidatos', attachOptionalUser, (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) {
      return res.status(404).json({ error: 'No existe proceso electoral configurado.' });
    }

    const isPrivileged = req.user && ['ADMIN', 'OPERADOR_MESA'].includes(req.user.role);
    const schedule = evaluateProcessSchedule(proceso);

    // Regla del enunciado: La presentación solo está disponible mientras el proceso electoral esté abierto
    if (!schedule.open && !isPrivileged) {
      return res.status(403).json({
        error:
          'La presentación de candidatos solo está disponible mientras el proceso electoral esté abierto.',
        motivo: schedule.reason,
        estado_proceso: proceso.estado,
      });
    }

    const listasRaw = db.all(
      'SELECT * FROM listas WHERE proceso_id = ? ORDER BY numero ASC',
      [proceso.id]
    );
    const candidatos = db.all(
      `SELECT c.* FROM candidatos c
       JOIN listas l ON l.id = c.lista_id
       WHERE l.proceso_id = ?
       ORDER BY l.numero ASC, c.dignidad DESC, c.orden ASC`,
      [proceso.id]
    );

    const listas = listasRaw.map((l) => {
      let propuestas = [];
      try {
        propuestas = JSON.parse(l.propuestas || '[]');
      } catch {
        propuestas = [];
      }
      const cands = candidatos.filter((c) => c.lista_id === l.id);
      return {
        ...l,
        propuestas,
        presidente: cands.find((c) => c.dignidad === 'PRESIDENTE') || null,
        directores: cands.filter((c) => c.dignidad === 'DIRECTOR'),
      };
    });

    res.json({
      proceso: {
        id: proceso.id,
        nombre: proceso.nombre,
        estado: proceso.estado,
        cupos_directores: proceso.cupos_directores,
        permite_voto_parcial_directores: proceso.permite_voto_parcial_directores === 1,
        horario_abierto: schedule.open,
      },
      listas,
      opciones_especiales: [
        {
          tipo: 'BLANCO',
          titulo: 'Voto en Blanco',
          descripcion:
            'Expresa su participación sin asignar preferencia a ningún candidato en la dignidad correspondiente (Presidente y/o Directores).',
        },
        {
          tipo: 'NULO',
          titulo: 'Voto Nulo',
          descripcion:
            'Opción explícita de anulación de la dignidad. También se recuerda que elegir más de un Presidente o exceder los 8 Directores invalida la selección.',
        },
      ],
    });
  });

  router.get('/sedes-mesas', (_req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) {
      return res.status(404).json({ error: 'No existe proceso electoral configurado.' });
    }

    const sedes = db.all('SELECT * FROM sedes WHERE proceso_id = ? ORDER BY id ASC', [proceso.id]);
    const mesas = db.all(
      `SELECT m.*,
              (SELECT COUNT(*) FROM padron_votantes pv WHERE pv.mesa_id = m.id AND pv.habilitado = 1) AS habilitados,
              (SELECT COUNT(*) FROM padron_votantes pv WHERE pv.mesa_id = m.id AND pv.ha_votado = 1) AS votaron_padron,
              (SELECT COUNT(*) FROM votos_anonimos va WHERE va.mesa_id = m.id) AS total_papeletas
       FROM mesas m
       JOIN sedes s ON s.id = m.sede_id
       WHERE s.proceso_id = ?
       ORDER BY s.id ASC, m.numero ASC`,
      [proceso.id]
    );

    const data = sedes.map((s) => ({
      ...s,
      mesas: mesas
        .filter((m) => m.sede_id === s.id)
        .map((m) => ({
          ...m,
          rango: `${m.letra_inicio}–${m.letra_fin}`,
        })),
    }));

    res.json({ proceso_id: proceso.id, sedes: data });
  });

  router.get('/sedes-mesas/consultar', (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso electoral.' });

    const sedeCodigo = String(req.query.sedeCodigo || '').trim().toUpperCase();
    const apellido = String(req.query.apellido || '').trim();

    if (!sedeCodigo || !apellido) {
      return res.status(400).json({ error: 'Indique la sede y su apellido para consultar su mesa.' });
    }

    const sede = db.get('SELECT * FROM sedes WHERE proceso_id = ? AND codigo = ?', [
      proceso.id,
      sedeCodigo,
    ]);
    if (!sede) {
      return res.status(404).json({ error: 'Sede no encontrada.' });
    }

    const mesas = db.all('SELECT * FROM mesas WHERE sede_id = ? ORDER BY numero ASC', [sede.id]);
    const mesa = findMesaForApellido(mesas, apellido);

    if (!mesa) {
      return res.status(400).json({ error: 'No se pudo determinar una inicial alfabética válida.' });
    }

    res.json({
      inicial: normalizeInitialLetter(apellido),
      sede: { id: sede.id, codigo: sede.codigo, nombre: sede.nombre, direccion: sede.direccion },
      mesa: {
        id: mesa.id,
        numero: mesa.numero,
        nombre: mesa.nombre,
        rango: `${mesa.letra_inicio}–${mesa.letra_fin}`,
        estado: mesa.estado,
      },
    });
  });

  return router;
}
