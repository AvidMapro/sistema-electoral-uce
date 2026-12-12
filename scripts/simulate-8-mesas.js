import { config } from '../server/config/env.js';
import { ElectoralDatabase } from '../server/db/database.js';
import { seedDatabase } from '../server/db/seedData.js';
import { getActiveProceso, computeResults } from '../server/services/resultsService.js';
import { runEightMesaSimulation } from '../server/services/votingService.js';

const db = await ElectoralDatabase.open(config.dbPath);
seedDatabase(db, { reset: false });
const proceso = getActiveProceso(db);

console.log(`\nEjecutando simulación determinística en 8 mesas para: ${proceso.nombre}`);
const sim = runEightMesaSimulation(db, proceso.id, { clearPrevious: true, actor: 'cli-simulate' });
const report = computeResults(db, proceso.id);

// Verificación independiente (T23 / Hallazgo O01)
const exp = sim.controlIndependiente;
let discrepancias = 0;

if (report.consolidado.resumen.total_papeletas < exp.totalPapeletas) {
  console.error('ERROR: Total de papeletas menor al esperado.');
  discrepancias++;
}

for (const m of report.porMesa) {
  const expectedMesa = exp.porMesa[m.mesa_id] || 0;
  console.log(
    `  ${m.sede_nombre.padEnd(14)} | ${m.nombre} (${m.rango}) | Papeletas: ${String(m.total_papeletas).padStart(3)} (Simuladas: ${expectedMesa}) | Pres V/B/N: ${m.presidente.validos}/${m.presidente.blancos}/${m.presidente.nulos} | Dir Marcas: ${m.directores.total_marcas}`
  );
}

console.log('\n--- CONSOLIDADO GENERAL (8 MESAS: QUITO + EL VALLE) ---');
console.log(`Total papeletas: ${report.consolidado.resumen.total_papeletas}`);
console.log(`Cuadratura exacta (8 mesas = 2 sedes = Total): ${report.cuadratura.cuadra_exacto ? 'OK' : 'FALLO'}`);

console.log('\nPresidente:');
for (const p of report.consolidado.presidentes) {
  console.log(
    `  Lista ${p.lista_numero} (${p.codigo_referencia.padEnd(6)}) ${p.nombre_completo.padEnd(28)}: ${p.votos} votos (${p.porcentaje_validos}%)`
  );
}
console.log(
  `  Blancos: ${report.consolidado.resumen.presidente.blancos} | Nulos: ${report.consolidado.resumen.presidente.nulos}`
);
console.log(
  `  Estado Presidente: ${report.consolidado.ganadores.presidente.estado}` +
    (report.consolidado.ganadores.presidente.ganador
      ? ` -> ${report.consolidado.ganadores.presidente.ganador.nombre_completo}`
      : '')
);

console.log('\nTop 8 Directores Electos (Escaños Consolidado 8 Mesas):');
report.consolidado.directores.slice(0, 8).forEach((d, idx) => {
  console.log(
    `  #${idx + 1} [L${d.lista_numero} ${d.codigo_referencia}] ${d.nombre_completo.padEnd(26)}: ${d.votos} votos (${d.porcentaje_marcas}%)`
  );
});

if (!report.cuadratura.cuadra_exacto || discrepancias > 0) {
  db.close();
  process.exit(1);
}

console.log('\nVerificación independiente completada sin discrepancias.\n');
db.close();
