import express from 'express';
import { attachOptionalUser } from '../middleware/auth.js';
import { getActiveProceso, computeResults, buildResultsCsv } from '../services/resultsService.js';

export function createResultsRouter(db) {
  const router = express.Router();

  function checkVisibility(proceso, user) {
    const isPrivileged = user && ['ADMIN', 'OPERADOR_MESA'].includes(user.role);
    if (proceso.estado !== 'CERRADO' && !isPrivileged) {
      return {
        allowed: false,
        message:
          'Los resultados públicos se habilitan únicamente después del cierre oficial del proceso electoral.',
      };
    }
    return { allowed: true };
  }

  router.get('/', attachOptionalUser, (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso electoral.' });

    const access = checkVisibility(proceso, req.user);
    if (!access.allowed) {
      return res.status(403).json({
        error: access.message,
        estado_proceso: proceso.estado,
      });
    }

    const report = computeResults(db, proceso.id, {
      sedeId: req.query.sedeId,
      mesaId: req.query.mesaId,
    });

    res.json(report);
  });

  router.get('/exportar', attachOptionalUser, (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso electoral.' });

    const access = checkVisibility(proceso, req.user);
    if (!access.allowed) {
      return res.status(403).json({ error: access.message });
    }

    const formato = String(req.query.formato || 'csv').toLowerCase();
    const report = computeResults(db, proceso.id, {
      sedeId: req.query.sedeId,
      mesaId: req.query.mesaId,
    });

    if (formato === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="resultados-electorales-${proceso.estado.toLowerCase()}.json"`
      );
      return res.send(JSON.stringify(report, null, 2));
    }

    const csv = buildResultsCsv(report);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="resultados-electorales-${proceso.estado.toLowerCase()}.csv"`
    );
    return res.send(csv);
  });

  return router;
}
