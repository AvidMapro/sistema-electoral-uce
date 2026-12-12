import express from 'express';
import bcrypt from 'bcryptjs';
import { signToken, requireAuth } from '../middleware/auth.js';
import { getActiveProceso } from '../services/resultsService.js';

export function createAuthRouter(db) {
  const router = express.Router();

  router.post('/login-votante', (req, res) => {
    const cedula = String(req.body?.cedula || '').trim();
    const clave = String(req.body?.clave || '');

    if (!cedula || !clave) {
      return res.status(400).json({ error: 'Debe ingresar su cédula y clave de acceso.' });
    }

    const proceso = getActiveProceso(db);
    if (!proceso) {
      return res.status(404).json({ error: 'No existe un proceso electoral activo.' });
    }

    const votante = db.get(
      `SELECT pv.*, m.nombre AS mesa_nombre, m.numero AS mesa_numero,
              m.letra_inicio, m.letra_fin, m.estado AS mesa_estado,
              s.nombre AS sede_nombre, s.codigo AS sede_codigo
       FROM padron_votantes pv
       JOIN mesas m ON m.id = pv.mesa_id
       JOIN sedes s ON s.id = pv.sede_id
       WHERE pv.proceso_id = ? AND pv.cedula = ?`,
      [proceso.id, cedula]
    );

    if (!votante || !bcrypt.compareSync(clave, votante.password_hash)) {
      return res.status(401).json({ error: 'Cédula o clave incorrecta, o no consta en el padrón.' });
    }

    if (!votante.habilitado) {
      return res.status(403).json({ error: 'Su cuenta está inhabilitada en el padrón electoral.' });
    }

    const comprobante = db.get(
      'SELECT codigo_comprobante, emitido_fecha FROM participacion_comprobantes WHERE proceso_id = ? AND votante_id = ?',
      [proceso.id, votante.id]
    );

    const token = signToken({
      id: votante.id,
      role: 'VOTANTE',
      cedula: votante.cedula,
      procesoId: proceso.id,
    });

    res.json({
      token,
      user: {
        id: votante.id,
        role: 'VOTANTE',
        cedula: votante.cedula,
        nombres: votante.nombres,
        apellidos: votante.apellidos,
        sede_id: votante.sede_id,
        sede_codigo: votante.sede_codigo,
        sede_nombre: votante.sede_nombre,
        mesa_id: votante.mesa_id,
        mesa_numero: votante.mesa_numero,
        mesa_nombre: votante.mesa_nombre,
        rango_mesa: `${votante.letra_inicio}–${votante.letra_fin}`,
        mesa_estado: votante.mesa_estado,
        ha_votado: votante.ha_votado === 1,
        comprobante: comprobante || null,
      },
    });
  });

  router.post('/login-admin', (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Debe ingresar usuario y contraseña administrativa.' });
    }

    const admin = db.get('SELECT * FROM usuarios_admin WHERE lower(username) = ? AND activo = 1', [
      username,
    ]);

    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Credenciales administrativas incorrectas.' });
    }

    const token = signToken({
      id: admin.id,
      role: admin.rol,
      username: admin.username,
      nombre_completo: admin.nombre_completo,
    });

    res.json({
      token,
      user: {
        id: admin.id,
        role: admin.rol,
        username: admin.username,
        nombre_completo: admin.nombre_completo,
      },
    });
  });

  router.get('/me', requireAuth(), (req, res) => {
    if (req.user.role === 'VOTANTE') {
      const votante = db.get(
        `SELECT pv.id, pv.proceso_id, pv.cedula, pv.nombres, pv.apellidos, pv.habilitado, pv.ha_votado,
                pv.sede_id, pv.mesa_id, m.nombre AS mesa_nombre, m.numero AS mesa_numero,
                m.letra_inicio, m.letra_fin, m.estado AS mesa_estado,
                s.nombre AS sede_nombre, s.codigo AS sede_codigo
         FROM padron_votantes pv
         JOIN mesas m ON m.id = pv.mesa_id
         JOIN sedes s ON s.id = pv.sede_id
         WHERE pv.id = ?`,
        [req.user.id]
      );
      if (!votante) return res.status(404).json({ error: 'Votante no encontrado.' });
      const comprobante = db.get(
        'SELECT codigo_comprobante, emitido_fecha FROM participacion_comprobantes WHERE proceso_id = ? AND votante_id = ?',
        [votante.proceso_id, votante.id]
      );
      return res.json({
        user: {
          ...votante,
          role: 'VOTANTE',
          rango_mesa: `${votante.letra_inicio}–${votante.letra_fin}`,
          ha_votado: votante.ha_votado === 1,
          comprobante: comprobante || null,
        },
      });
    }

    const admin = db.get(
      'SELECT id, username, nombre_completo, rol AS role FROM usuarios_admin WHERE id = ? AND activo = 1',
      [req.user.id]
    );
    if (!admin) return res.status(404).json({ error: 'Usuario administrativo no encontrado.' });
    return res.json({ user: admin });
  });

  return router;
}
