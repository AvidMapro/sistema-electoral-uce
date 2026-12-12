import express from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../middleware/auth.js';
import { getActiveProceso, computeResults } from '../services/resultsService.js';
import {
  validateMesaRanges,
  findMesaForApellido,
  normalizeInitialLetter,
} from '../services/alphabetService.js';
import { runEightMesaSimulation, ElectoralError } from '../services/votingService.js';
import { seedDatabase } from '../db/seedData.js';

function makeAvatarDataUri(nombres, apellidos, accentHex = '#1e3a8a') {
  const initials = `${(nombres || 'C').trim()[0] || 'C'}${(apellidos || 'E').trim()[0] || 'E'}`.toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="32" fill="#0A0A0A"/>
    <circle cx="130" cy="30" r="10" fill="${accentHex}"/>
    <text x="80" y="98" font-family="system-ui, -apple-system, sans-serif" font-size="54" font-weight="700" letter-spacing="-2" fill="#FFFFFF" text-anchor="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createAdminRouter(db) {
  const router = express.Router();

  const logAudit = (procesoId, actor, accion, detalle) => {
    db.run(
      'INSERT INTO auditoria_eventos (proceso_id, actor, accion, detalle) VALUES (?, ?, ?, ?)',
      [procesoId, actor, accion, detalle]
    );
  };

  // Actualizar configuración y estado del proceso electoral (solo ADMIN)
  router.put('/proceso', requireAuth(['ADMIN']), (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso electoral.' });

    const nombre = String(req.body?.nombre ?? proceso.nombre).trim();
    const descripcion = String(req.body?.descripcion ?? proceso.descripcion).trim();
    const fecha_inicio = String(req.body?.fecha_inicio ?? proceso.fecha_inicio);
    const fecha_fin = String(req.body?.fecha_fin ?? proceso.fecha_fin);
    const estado = String(req.body?.estado ?? proceso.estado).toUpperCase();
    const cupos_directores = Number(req.body?.cupos_directores ?? proceso.cupos_directores);
    const permite_voto_parcial_directores =
      req.body?.permite_voto_parcial_directores !== undefined
        ? req.body.permite_voto_parcial_directores
          ? 1
          : 0
        : proceso.permite_voto_parcial_directores;

    if (!nombre) return res.status(400).json({ error: 'El nombre del proceso es obligatorio.' });
    if (!['CONFIGURACION', 'ABIERTO', 'CERRADO'].includes(estado)) {
      return res.status(400).json({ error: 'Estado de proceso inválido.' });
    }
    if (new Date(fecha_fin) <= new Date(fecha_inicio)) {
      return res
        .status(400)
        .json({ error: 'La fecha de cierre debe ser posterior a la fecha de inicio.' });
    }
    if (!Number.isInteger(cupos_directores) || cupos_directores < 1 || cupos_directores > 20) {
      return res.status(400).json({ error: 'Los cupos de directores deben estar entre 1 y 20.' });
    }

    db.transaction(() => {
      db.run(
        `UPDATE procesos_electorales
         SET nombre = ?, descripcion = ?, fecha_inicio = ?, fecha_fin = ?,
             estado = ?, cupos_directores = ?, permite_voto_parcial_directores = ?
         WHERE id = ?`,
        [
          nombre,
          descripcion,
          fecha_inicio,
          fecha_fin,
          estado,
          cupos_directores,
          permite_voto_parcial_directores,
          proceso.id,
        ]
      );
      if (estado === 'CERRADO') {
        db.run(
          `UPDATE mesas SET estado = 'CERRADA'
           WHERE sede_id IN (SELECT id FROM sedes WHERE proceso_id = ?)`,
          [proceso.id]
        );
      }
      logAudit(
        proceso.id,
        req.user.username,
        'ACTUALIZAR_PROCESO',
        `Estado: ${estado} | Horario: ${fecha_inicio} a ${fecha_fin}`
      );
    });

    const updated = db.get('SELECT * FROM procesos_electorales WHERE id = ?', [proceso.id]);
    res.json({ proceso: updated });
  });

  // Gestión de Listas (CRUD - solo ADMIN)
  router.post('/listas', requireAuth(['ADMIN']), (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso.' });

    const numero = Number(req.body?.numero);
    const nombre = String(req.body?.nombre || '').trim();
    const siglas = String(req.body?.siglas || '').trim().toUpperCase();
    const eslogan = String(req.body?.eslogan || '').trim();
    const color_hex = String(req.body?.color_hex || '#2563eb').trim();
    const propuestas = Array.isArray(req.body?.propuestas) ? req.body.propuestas : [];

    if (!Number.isInteger(numero) || numero < 1 || !nombre) {
      return res.status(400).json({ error: 'Número de lista válido y nombre son obligatorios.' });
    }

    try {
      const result = db.run(
        `INSERT INTO listas (proceso_id, numero, nombre, siglas, eslogan, color_hex, propuestas)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [proceso.id, numero, nombre, siglas, eslogan, color_hex, JSON.stringify(propuestas)]
      );
      logAudit(proceso.id, req.user.username, 'CREAR_LISTA', `Lista ${numero}: ${nombre}`);
      const created = db.get('SELECT * FROM listas WHERE id = ?', [result.lastInsertRowid]);
      res.status(201).json({ lista: { ...created, propuestas } });
    } catch {
      res.status(409).json({ error: `Ya existe una lista con el número ${numero}.` });
    }
  });

  router.put('/listas/:id', requireAuth(['ADMIN']), (req, res) => {
    const lista = db.get('SELECT * FROM listas WHERE id = ?', [Number(req.params.id)]);
    if (!lista) return res.status(404).json({ error: 'Lista no encontrada.' });

    const nombre = String(req.body?.nombre ?? lista.nombre).trim();
    const siglas = String(req.body?.siglas ?? lista.siglas).trim().toUpperCase();
    const eslogan = String(req.body?.eslogan ?? lista.eslogan).trim();
    const color_hex = String(req.body?.color_hex ?? lista.color_hex).trim();
    const propuestas = Array.isArray(req.body?.propuestas)
      ? JSON.stringify(req.body.propuestas)
      : lista.propuestas;

    if (!nombre) return res.status(400).json({ error: 'El nombre de la lista es obligatorio.' });

    db.run(
      'UPDATE listas SET nombre = ?, siglas = ?, eslogan = ?, color_hex = ?, propuestas = ? WHERE id = ?',
      [nombre, siglas, eslogan, color_hex, propuestas, lista.id]
    );
    logAudit(lista.proceso_id, req.user.username, 'EDITAR_LISTA', `Lista ${lista.numero}: ${nombre}`);
    const updated = db.get('SELECT * FROM listas WHERE id = ?', [lista.id]);
    res.json({ lista: { ...updated, propuestas: JSON.parse(updated.propuestas || '[]') } });
  });

  // Gestión de Candidatos (solo ADMIN)
  router.post('/candidatos', requireAuth(['ADMIN']), (req, res) => {
    const listaId = Number(req.body?.lista_id);
    const lista = db.get('SELECT * FROM listas WHERE id = ?', [listaId]);
    if (!lista) return res.status(404).json({ error: 'Lista destino no encontrada.' });

    const dignidad = String(req.body?.dignidad || '').toUpperCase();
    const nombres = String(req.body?.nombres || '').trim();
    const apellidos = String(req.body?.apellidos || '').trim();
    const codigo_referencia = String(req.body?.codigo_referencia || '').trim().toUpperCase();
    const propuesta_clave = String(req.body?.propuesta_clave || '').trim();
    const biografia = String(req.body?.biografia || '').trim();

    if (!['PRESIDENTE', 'DIRECTOR'].includes(dignidad)) {
      return res.status(400).json({ error: 'Dignidad inválida (PRESIDENTE o DIRECTOR).' });
    }
    if (!nombres || !apellidos) {
      return res.status(400).json({ error: 'Nombres y apellidos del candidato son obligatorios.' });
    }

    if (dignidad === 'PRESIDENTE') {
      const existingPres = db.get(
        "SELECT id FROM candidatos WHERE lista_id = ? AND dignidad = 'PRESIDENTE'",
        [listaId]
      );
      if (existingPres) {
        return res.status(409).json({
          error: 'Esta lista ya tiene un candidato a Presidente registrado.',
        });
      }
    } else {
      const countDir = db.get(
        "SELECT COUNT(*) AS total FROM candidatos WHERE lista_id = ? AND dignidad = 'DIRECTOR'",
        [listaId]
      );
      if (countDir.total >= 8) {
        return res.status(409).json({
          error: 'Esta lista ya alcanzó el límite de 8 directores.',
        });
      }
    }

    const ordenRow = db.get(
      'SELECT COALESCE(MAX(orden), 0) + 1 AS next_orden FROM candidatos WHERE lista_id = ? AND dignidad = ?',
      [listaId, dignidad]
    );
    const foto_url =
      String(req.body?.foto_url || '').trim() ||
      makeAvatarDataUri(nombres, apellidos, lista.color_hex);

    const cargo_etiqueta =
      dignidad === 'PRESIDENTE'
        ? 'Candidato a Presidente'
        : `Director ${ordenRow.next_orden}${codigo_referencia ? ` (${codigo_referencia})` : ''}`;

    const created = db.run(
      `INSERT INTO candidatos
       (lista_id, dignidad, codigo_referencia, orden, nombres, apellidos, cargo_etiqueta, biografia, propuesta_clave, foto_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        listaId,
        dignidad,
        codigo_referencia || (dignidad === 'PRESIDENTE' ? 'PRES' : `DIR${ordenRow.next_orden}`),
        ordenRow.next_orden,
        nombres,
        apellidos,
        cargo_etiqueta,
        biografia,
        propuesta_clave,
        foto_url,
      ]
    );

    logAudit(
      lista.proceso_id,
      req.user.username,
      'CREAR_CANDIDATO',
      `${dignidad}: ${nombres} ${apellidos} (Lista ${lista.numero})`
    );

    res.status(201).json({
      candidato: db.get('SELECT * FROM candidatos WHERE id = ?', [created.lastInsertRowid]),
    });
  });

  router.put('/candidatos/:id', requireAuth(['ADMIN']), (req, res) => {
    const cand = db.get(
      `SELECT c.*, l.proceso_id, l.color_hex FROM candidatos c JOIN listas l ON l.id = c.lista_id WHERE c.id = ?`,
      [Number(req.params.id)]
    );
    if (!cand) return res.status(404).json({ error: 'Candidato no encontrado.' });

    const nombres = String(req.body?.nombres ?? cand.nombres).trim();
    const apellidos = String(req.body?.apellidos ?? cand.apellidos).trim();
    const propuesta_clave = String(req.body?.propuesta_clave ?? cand.propuesta_clave).trim();
    const biografia = String(req.body?.biografia ?? cand.biografia).trim();
    const codigo_referencia = String(req.body?.codigo_referencia ?? cand.codigo_referencia).trim();

    if (!nombres || !apellidos) {
      return res.status(400).json({ error: 'Nombres y apellidos son obligatorios.' });
    }

    db.run(
      `UPDATE candidatos SET nombres = ?, apellidos = ?, propuesta_clave = ?, biografia = ?, codigo_referencia = ? WHERE id = ?`,
      [nombres, apellidos, propuesta_clave, biografia, codigo_referencia, cand.id]
    );
    logAudit(cand.proceso_id, req.user.username, 'EDITAR_CANDIDATO', `${nombres} ${apellidos}`);
    res.json({ candidato: db.get('SELECT * FROM candidatos WHERE id = ?', [cand.id]) });
  });

  // Configurar rangos alfabéticos de mesas de una sede (solo ADMIN)
  router.put('/sedes/:sedeId/mesas', requireAuth(['ADMIN']), (req, res) => {
    const sede = db.get('SELECT * FROM sedes WHERE id = ?', [Number(req.params.sedeId)]);
    if (!sede) return res.status(404).json({ error: 'Sede no encontrada.' });

    const mesasInput = req.body?.mesas;
    const validation = validateMesaRanges(mesasInput);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    db.transaction(() => {
      for (const m of mesasInput) {
        const inicio = normalizeInitialLetter(m.letra_inicio);
        const fin = normalizeInitialLetter(m.letra_fin);
        db.run(
          'UPDATE mesas SET letra_inicio = ?, letra_fin = ? WHERE id = ? AND sede_id = ?',
          [inicio, fin, Number(m.id), sede.id]
        );
      }

      // Reasignar automáticamente votantes del padrón de esa sede según los nuevos rangos
      const updatedMesas = db.all('SELECT * FROM mesas WHERE sede_id = ? ORDER BY numero ASC', [
        sede.id,
      ]);
      const votantes = db.all('SELECT id, apellidos FROM padron_votantes WHERE sede_id = ?', [
        sede.id,
      ]);
      for (const v of votantes) {
        const targetMesa = findMesaForApellido(updatedMesas, v.apellidos);
        if (targetMesa) {
          db.run('UPDATE padron_votantes SET mesa_id = ? WHERE id = ?', [targetMesa.id, v.id]);
        }
      }

      logAudit(
        sede.proceso_id,
        req.user.username,
        'ACTUALIZAR_RANGOS_MESAS',
        `Rangos actualizados en ${sede.nombre}`
      );
    });

    const mesas = db.all('SELECT * FROM mesas WHERE sede_id = ? ORDER BY numero ASC', [sede.id]);
    res.json({ sede, mesas });
  });

  // Abrir/Cerrar una mesa específica (ADMIN u OPERADOR_MESA)
  router.patch('/mesas/:mesaId/estado', requireAuth(['ADMIN', 'OPERADOR_MESA']), (req, res) => {
    const mesa = db.get(
      `SELECT m.*, s.proceso_id, s.nombre AS sede_nombre
       FROM mesas m JOIN sedes s ON s.id = m.sede_id WHERE m.id = ?`,
      [Number(req.params.mesaId)]
    );
    if (!mesa) return res.status(404).json({ error: 'Mesa no encontrada.' });

    const estado = String(req.body?.estado || '').toUpperCase();
    if (!['ABIERTA', 'CERRADA'].includes(estado)) {
      return res.status(400).json({ error: 'Estado de mesa inválido (ABIERTA o CERRADA).' });
    }

    db.run('UPDATE mesas SET estado = ? WHERE id = ?', [estado, mesa.id]);
    logAudit(
      mesa.proceso_id,
      req.user.username,
      'CAMBIO_ESTADO_MESA',
      `${mesa.sede_nombre} - ${mesa.nombre}: ${estado}`
    );

    res.json({ mesa: db.get('SELECT * FROM mesas WHERE id = ?', [mesa.id]) });
  });

  // Gestión de Padrón Electoral (ADMIN u OPERADOR_MESA consulta; ADMIN crea/modifica)
  router.get('/padron', requireAuth(['ADMIN', 'OPERADOR_MESA']), (_req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso.' });

    const votantes = db.all(
      `SELECT pv.id, pv.cedula, pv.nombres, pv.apellidos, pv.correo,
              pv.habilitado, pv.ha_votado,
              s.id AS sede_id, s.codigo AS sede_codigo, s.nombre AS sede_nombre,
              m.id AS mesa_id, m.numero AS mesa_numero, m.nombre AS mesa_nombre,
              m.letra_inicio, m.letra_fin
       FROM padron_votantes pv
       JOIN sedes s ON s.id = pv.sede_id
       JOIN mesas m ON m.id = pv.mesa_id
       WHERE pv.proceso_id = ?
       ORDER BY s.id ASC, m.numero ASC, pv.apellidos ASC`,
      [proceso.id]
    );

    res.json({
      votantes: votantes.map((v) => ({
        ...v,
        habilitado: v.habilitado === 1,
        ha_votado: v.ha_votado === 1,
        rango_mesa: `${v.letra_inicio}–${v.letra_fin}`,
      })),
    });
  });

  router.post('/padron', requireAuth(['ADMIN']), (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso.' });

    const cedula = String(req.body?.cedula || '').trim();
    const nombres = String(req.body?.nombres || '').trim();
    const apellidos = String(req.body?.apellidos || '').trim();
    const correo = String(req.body?.correo || '').trim();
    const clave = String(req.body?.clave || 'Voto2026!');
    const sedeId = Number(req.body?.sede_id);

    if (!cedula || !nombres || !apellidos || !sedeId) {
      return res
        .status(400)
        .json({ error: 'Cédula, nombres, apellidos y sede son campos obligatorios.' });
    }
    if (!/^\d{6,13}$/.test(cedula)) {
      return res.status(400).json({ error: 'La cédula debe contener entre 6 y 13 dígitos numéricos.' });
    }

    const mesas = db.all('SELECT * FROM mesas WHERE sede_id = ? ORDER BY numero ASC', [sedeId]);
    const mesa = findMesaForApellido(mesas, apellidos);
    if (!mesa) {
      return res
        .status(400)
        .json({ error: 'No se encontró una mesa alfabética válida para el apellido ingresado.' });
    }

    const passwordHash = bcrypt.hashSync(clave, 10);

    try {
      const inserted = db.run(
        `INSERT INTO padron_votantes
         (proceso_id, cedula, nombres, apellidos, correo, sede_id, mesa_id, password_hash, habilitado, ha_votado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`,
        [proceso.id, cedula, nombres, apellidos, correo, sedeId, mesa.id, passwordHash]
      );
      logAudit(
        proceso.id,
        req.user.username,
        'REGISTRAR_VOTANTE',
        `Cédula ${cedula} asignada a ${mesa.nombre} (${mesa.letra_inicio}-${mesa.letra_fin})`
      );
      res.status(201).json({
        votante: {
          id: inserted.lastInsertRowid,
          cedula,
          nombres,
          apellidos,
          sede_id: sedeId,
          mesa_id: mesa.id,
          mesa_nombre: mesa.nombre,
          rango_mesa: `${mesa.letra_inicio}–${mesa.letra_fin}`,
        },
      });
    } catch {
      res.status(409).json({ error: `La cédula ${cedula} ya se encuentra registrada en el padrón.` });
    }
  });

  router.patch('/padron/:id/habilitado', requireAuth(['ADMIN']), (req, res) => {
    const votante = db.get('SELECT * FROM padron_votantes WHERE id = ?', [Number(req.params.id)]);
    if (!votante) return res.status(404).json({ error: 'Votante no encontrado.' });
    const habilitado = req.body?.habilitado ? 1 : 0;
    db.run('UPDATE padron_votantes SET habilitado = ? WHERE id = ?', [habilitado, votante.id]);
    logAudit(
      votante.proceso_id,
      req.user.username,
      'CAMBIO_HABILITACION',
      `Votante ${votante.cedula}: ${habilitado ? 'HABILITADO' : 'INHABILITADO'}`
    );
    res.json({ id: votante.id, habilitado: habilitado === 1 });
  });

  // Simulación controlada de las 8 mesas (T23)
  router.post('/simulacion', requireAuth(['ADMIN']), (req, res) => {
    const proceso = getActiveProceso(db);
    if (!proceso) return res.status(404).json({ error: 'No existe proceso.' });

    try {
      const sim = runEightMesaSimulation(db, proceso.id, {
        clearPrevious: true,
        actor: req.user.username,
      });
      const report = computeResults(db, proceso.id);
      res.json({
        mensaje: `Simulación completada en ${sim.mesasSimuladas} mesas (${sim.papeletasGeneradas} papeletas).`,
        simulacion: sim,
        cuadratura: report.cuadratura,
      });
    } catch (err) {
      if (err instanceof ElectoralError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({ error: 'Error al ejecutar simulación.' });
    }
  });

  // Reiniciar base de datos de demostración
  router.post('/reset-demo', requireAuth(['ADMIN']), (_req, res) => {
    seedDatabase(db, { reset: true });
    res.json({ mensaje: 'Entorno de demostración restablecido a su estado inicial limpio.' });
  });

  router.get('/auditoria', requireAuth(['ADMIN']), (_req, res) => {
    const eventos = db.all('SELECT * FROM auditoria_eventos ORDER BY id DESC LIMIT 50');
    res.json({ eventos });
  });

  return router;
}
