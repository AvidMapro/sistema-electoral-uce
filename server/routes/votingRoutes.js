import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { castSecretVote, ElectoralError } from '../services/votingService.js';

export function createVotingRouter(db) {
  const router = express.Router();

  router.post('/emitir', requireAuth(['VOTANTE']), (req, res) => {
    try {
      const comprobante = castSecretVote(db, req.user.id, req.body);
      res.status(201).json({
        mensaje: 'Su voto secreto ha sido registrado exitosamente.',
        comprobante,
      });
    } catch (err) {
      if (err instanceof ElectoralError) {
        return res.status(err.statusCode).json({
          error: err.message,
          detalles: err.details || undefined,
        });
      }
      return res.status(500).json({ error: 'Error interno al registrar el voto.' });
    }
  });

  router.get('/comprobante', requireAuth(['VOTANTE']), (req, res) => {
    const row = db.get(
      `SELECT pc.codigo_comprobante, pc.emitido_fecha,
              p.nombre AS proceso_nombre,
              s.nombre AS sede_nombre,
              m.nombre AS mesa_nombre, m.letra_inicio, m.letra_fin,
              pv.nombres, pv.apellidos, pv.cedula
       FROM participacion_comprobantes pc
       JOIN procesos_electorales p ON p.id = pc.proceso_id
       JOIN padron_votantes pv ON pv.id = pc.votante_id
       JOIN mesas m ON m.id = pc.mesa_id
       JOIN sedes s ON s.id = m.sede_id
       WHERE pc.votante_id = ?`,
      [req.user.id]
    );

    if (!row) {
      return res.status(404).json({ error: 'Aún no ha emitido su voto en este proceso.' });
    }

    res.json({
      comprobante: {
        codigo_comprobante: row.codigo_comprobante,
        emitido_fecha: row.emitido_fecha,
        proceso_nombre: row.proceso_nombre,
        sede_nombre: row.sede_nombre,
        mesa_nombre: row.mesa_nombre,
        rango_mesa: `${row.letra_inicio}–${row.letra_fin}`,
        votante_nombre: `${row.nombres} ${row.apellidos}`,
        votante_cedula: row.cedula,
        aviso_secreto:
          'Este comprobante certifica únicamente su participación electoral y no contiene vínculo alguno con las preferencias emitidas.',
      },
    });
  });

  return router;
}
