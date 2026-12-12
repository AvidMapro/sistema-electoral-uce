import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { ElectoralDatabase } from '../server/db/database.js';
import { seedDatabase } from '../server/db/seedData.js';
import { createApp } from '../server/app.js';
import { validateMesaRanges, findMesaForApellido } from '../server/services/alphabetService.js';
import { evaluateWinners } from '../server/services/ballotRulesService.js';
import { getActiveProceso, computeResults } from '../server/services/resultsService.js';
import { runEightMesaSimulation } from '../server/services/votingService.js';

async function createTestContext() {
  const db = await ElectoralDatabase.open(':memory:');
  seedDatabase(db, { reset: true });
  const app = createApp(db);
  return { db, app };
}

async function loginAs(app, role, credentials) {
  const url = role === 'VOTANTE' ? '/api/auth/login-votante' : '/api/auth/login-admin';
  const res = await request(app).post(url).send(credentials);
  expect(res.status).toBe(200);
  return res.body;
}

describe('Pruebas Unitarias — Rangos Alfabéticos de Mesas (R03 / T14)', () => {
  it('acepta 4 mesas contiguas A–C, D–J, K–Q, R–Z y asigna apellidos correctamente', () => {
    const mesas = [
      { numero: 1, letra_inicio: 'A', letra_fin: 'C' },
      { numero: 2, letra_inicio: 'D', letra_fin: 'J' },
      { numero: 3, letra_inicio: 'K', letra_fin: 'Q' },
      { numero: 4, letra_inicio: 'R', letra_fin: 'Z' },
    ];
    expect(validateMesaRanges(mesas).valid).toBe(true);
    expect(findMesaForApellido(mesas, 'Alvarado')?.numero).toBe(1);
    expect(findMesaForApellido(mesas, 'Ávila')?.numero).toBe(1);
    expect(findMesaForApellido(mesas, 'Díaz')?.numero).toBe(2);
    expect(findMesaForApellido(mesas, 'Manangón')?.numero).toBe(3);
    expect(findMesaForApellido(mesas, 'Ñacato')?.numero).toBe(3);
    expect(findMesaForApellido(mesas, 'Villalba')?.numero).toBe(4);
  });

  it('rechaza rangos con solapamiento o letras faltantes', () => {
    const solapado = [
      { numero: 1, letra_inicio: 'A', letra_fin: 'D' },
      { numero: 2, letra_inicio: 'D', letra_fin: 'Z' },
    ];
    expect(validateMesaRanges(solapado).valid).toBe(false);

    const incompleto = [
      { numero: 1, letra_inicio: 'A', letra_fin: 'C' },
      { numero: 2, letra_inicio: 'E', letra_fin: 'Z' },
    ];
    expect(validateMesaRanges(incompleto).valid).toBe(false);
  });
});

describe('Pruebas Unitarias — Ganadores y Empates (D04 / T20 / T24)', () => {
  it('detecta empate presidencial y empate en el corte del 8.º escaño de directores', () => {
    const pres = [
      { id: 1, lista_numero: 1, votos: 50 },
      { id: 2, lista_numero: 2, votos: 50 },
      { id: 3, lista_numero: 3, votos: 20 },
    ];
    const dirs = Array.from({ length: 10 }, (_, i) => ({
      id: i + 10,
      lista_numero: 1,
      orden: i + 1,
      votos: i < 7 ? 100 - i : i < 9 ? 40 : 10,
    }));

    const evalRes = evaluateWinners(pres, dirs, 8);
    expect(evalRes.presidente.estado).toBe('EMPATE_REQUIERE_DEFINICION');
    expect(evalRes.presidente.empatados).toHaveLength(2);
    expect(evalRes.directores.estado).toBe('EMPATE_EN_CORTE_ESCANOS');
    expect(evalRes.directores.electos).toHaveLength(7);
    expect(evalRes.directores.empatadosEnCorte).toHaveLength(2);
    expect(evalRes.directores.cuposDisponiblesEnEmpate).toBe(1);
  });
});

describe('Pruebas de Integración, Seguridad y Voto Secreto (T12–T25)', () => {
  let db;
  let app;

  beforeEach(async () => {
    const ctx = await createTestContext();
    db = ctx.db;
    app = ctx.app;
  });

  it('permite voto cruzado (1 Presidente + 8 Directores de distintas listas), emite comprobante y bloquea doble voto', async () => {
    const { token: voterToken } = await loginAs(app, 'VOTANTE', {
      cedula: '1710000001',
      clave: 'Voto2026!',
    });

    const ofertaRes = await request(app).get('/api/presentacion/candidatos');
    expect(ofertaRes.status).toBe(200);
    expect(ofertaRes.body.listas).toHaveLength(4);

    // Escoger Presidente de Lista 1 y 2 directores de cada una de las 4 listas (total 8 = voto cruzado)
    const presLista1 = ofertaRes.body.listas[0].presidente.id;
    const mixedDirectors = ofertaRes.body.listas.flatMap((l) =>
      l.directores.slice(0, 2).map((d) => d.id)
    );
    expect(mixedDirectors).toHaveLength(8);

    const voteRes = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'VALIDO', candidatoId: presLista1 },
        directores: { tipo: 'VALIDO', candidatoIds: mixedDirectors },
      });

    expect(voteRes.status).toBe(201);
    expect(voteRes.body.comprobante.codigo_comprobante).toMatch(/^UCE-/);
    // El comprobante jamás debe exponer preferencias de voto
    expect(voteRes.body.comprobante.candidato_presidente_id).toBeUndefined();
    expect(voteRes.body.comprobante.directores).toBeUndefined();

    // Segundo intento de voto del mismo ciudadano -> 409 Conflict (1 votante, 1 voto)
    const secondTry = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'BLANCO' },
        directores: { tipo: 'BLANCO' },
      });
    expect(secondTry.status).toBe(409);

    // Verificar separación física de identidad y voto en SQLite (voto secreto)
    const votoColumns = db.all('PRAGMA table_info(votos_anonimos)').map((c) => c.name);
    expect(votoColumns).not.toContain('votante_id');
    expect(votoColumns).not.toContain('cedula');
    expect(votoColumns).not.toContain('codigo_comprobante');
  });

  it('impide doble voto ante envíos concurrentes simultáneos (T25)', async () => {
    const { token: voterToken } = await loginAs(app, 'VOTANTE', {
      cedula: '1710000002',
      clave: 'Voto2026!',
    });

    const payload = {
      presidente: { tipo: 'BLANCO' },
      directores: { tipo: 'NULO' },
    };

    const [r1, r2, r3] = await Promise.all([
      request(app).post('/api/votacion/emitir').set('Authorization', `Bearer ${voterToken}`).send(payload),
      request(app).post('/api/votacion/emitir').set('Authorization', `Bearer ${voterToken}`).send(payload),
      request(app).post('/api/votacion/emitir').set('Authorization', `Bearer ${voterToken}`).send(payload),
    ]);

    const statuses = [r1.status, r2.status, r3.status].sort();
    expect(statuses).toEqual([201, 409, 409]);

    const totalVotes = db.get('SELECT COUNT(*) AS c FROM votos_anonimos').c;
    expect(totalVotes).toBe(1);
  });

  it('rechaza reglas inválidas sin dejar conteos parciales: 2 presidentes, menos de 8 directores, >8 directores y repetidos (T24)', async () => {
    const { token: voterToken } = await loginAs(app, 'VOTANTE', {
      cedula: '1710000003',
      clave: 'Voto2026!',
    });

    const oferta = (await request(app).get('/api/presentacion/candidatos')).body;
    const p1 = oferta.listas[0].presidente.id;
    const p2 = oferta.listas[1].presidente.id;
    const dirs = oferta.listas[0].directores.map((d) => d.id);

    // 2 presidentes -> rechazado
    const rTwoPres = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'VALIDO', candidatoIds: [p1, p2] },
        directores: { tipo: 'VALIDO', candidatoIds: dirs },
      });
    expect(rTwoPres.status).toBe(400);

    // Menos de 8 directores (5) -> rechazado
    const rFiveDir = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'VALIDO', candidatoId: p1 },
        directores: { tipo: 'VALIDO', candidatoIds: dirs.slice(0, 5) },
      });
    expect(rFiveDir.status).toBe(400);

    // Directores repetidos -> rechazado
    const rDupDir = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'VALIDO', candidatoId: p1 },
        directores: { tipo: 'VALIDO', candidatoIds: [dirs[0], dirs[0], ...dirs.slice(2, 8)] },
      });
    expect(rDupDir.status).toBe(400);

    // 9 directores -> rechazado
    const extraDir = oferta.listas[1].directores[0].id;
    const rNineDir = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({
        presidente: { tipo: 'VALIDO', candidatoId: p1 },
        directores: { tipo: 'VALIDO', candidatoIds: [...dirs, extraDir] },
      });
    expect(rNineDir.status).toBe(400);

    // Verificar rollback limpio: 0 votos guardados y votante sigue sin marcar
    expect(db.get('SELECT COUNT(*) AS c FROM votos_anonimos').c).toBe(0);
    expect(db.get("SELECT ha_votado FROM padron_votantes WHERE cedula = '1710000003'").ha_votado).toBe(0);
  });

  it('restringe presentación y votación al horario abierto, bloquea resultados antes del cierre y protege rutas admin (T12/T25)', async () => {
    const { token: voterToken } = await loginAs(app, 'VOTANTE', {
      cedula: '1710000004',
      clave: 'Voto2026!',
    });
    const { token: adminToken } = await loginAs(app, 'ADMIN', {
      username: 'admin',
      password: 'Admin2026!',
    });

    // Un votante no puede acceder a rutas administrativas
    const unauthAdmin = await request(app)
      .put('/api/admin/proceso')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({ estado: 'CERRADO' });
    expect(unauthAdmin.status).toBe(403);

    // Mientras el proceso está ABIERTO, público/votantes no ven resultados
    const publicResultsOpen = await request(app).get('/api/resultados');
    expect(publicResultsOpen.status).toBe(403);

    // Admin sí puede ver resultados preliminares
    const adminResultsOpen = await request(app)
      .get('/api/resultados')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminResultsOpen.status).toBe(200);
    expect(adminResultsOpen.body.proceso.etiqueta_oficial).toContain('PRELIMINARES');

    // Cerrar proceso como admin
    const closeRes = await request(app)
      .put('/api/admin/proceso')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estado: 'CERRADO' });
    expect(closeRes.status).toBe(200);

    // Con proceso cerrado: presentación pública se bloquea, votación se bloquea, resultados públicos se abren
    const presClosed = await request(app).get('/api/presentacion/candidatos');
    expect(presClosed.status).toBe(403);

    const voteClosed = await request(app)
      .post('/api/votacion/emitir')
      .set('Authorization', `Bearer ${voterToken}`)
      .send({ presidente: { tipo: 'BLANCO' }, directores: { tipo: 'BLANCO' } });
    expect(voteClosed.status).toBe(403);

    const publicResultsClosed = await request(app).get('/api/resultados');
    expect(publicResultsClosed.status).toBe(200);
    expect(publicResultsClosed.body.proceso.etiqueta_oficial).toContain('OFICIALES');
  });

  it('consolida exactamente las 8 mesas (Quito + El Valle) coincidiendo 100% con el control independiente (T19/T20/T23/O01)', () => {
    const proceso = getActiveProceso(db);
    const sim = runEightMesaSimulation(db, proceso.id, { clearPrevious: true, actor: 'test' });
    const report = computeResults(db, proceso.id);
    const exp = sim.controlIndependiente;

    expect(sim.mesasSimuladas).toBe(8);
    expect(sim.papeletasGeneradas).toBe(160);
    expect(report.cuadratura.cuadra_exacto).toBe(true);
    expect(report.consolidado.resumen.total_papeletas).toBe(exp.totalPapeletas);
    expect(report.consolidado.resumen.presidente.validos).toBe(exp.presidente.validos);
    expect(report.consolidado.resumen.presidente.blancos).toBe(exp.presidente.blancos);
    expect(report.consolidado.resumen.presidente.nulos).toBe(exp.presidente.nulos);
    expect(report.consolidado.resumen.directores.papeletas_validas).toBe(exp.directores.validosPapeletas);
    expect(report.consolidado.resumen.directores.blancos).toBe(exp.directores.blancos);
    expect(report.consolidado.resumen.directores.nulos).toBe(exp.directores.nulos);
    expect(report.consolidado.resumen.directores.total_marcas).toBe(exp.directores.totalMarcas);

    // Verificar candidato por candidato que total = Quito + El Valle = control independiente
    const quito = report.porSede.find((s) => s.codigo === 'QUITO');
    const valle = report.porSede.find((s) => s.codigo === 'EL_VALLE');

    for (const p of report.consolidado.presidentes) {
      const qv = quito.presidentes.find((x) => x.id === p.id).votos;
      const vv = valle.presidentes.find((x) => x.id === p.id).votos;
      expect(p.votos).toBe(qv + vv);
      expect(p.votos).toBe(exp.presidente.porCandidato[p.id] || 0);
    }

    for (const d of report.consolidado.directores) {
      const qv = quito.directores.find((x) => x.id === d.id).votos;
      const vv = valle.directores.find((x) => x.id === d.id).votos;
      expect(d.votos).toBe(qv + vv);
      expect(d.votos).toBe(exp.directores.porCandidato[d.id] || 0);
    }
  });
});
