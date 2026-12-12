# Fase 7 — Matriz de Trazabilidad, Manual de Usuario y Guion de Demostración (T28–T31 · Hitos H09–H10)

---

## 1. Matriz de Trazabilidad (`RF → CU → Módulo → Prueba → Estado`)

| ID RF | Caso de Uso | Módulo / Archivo Principal | Prueba Automatizada | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **RF-01** | CU-07, CU-08 | `server/routes/adminRoutes.js`, `AdminPage.jsx` | CP-06 | Completado |
| **RF-02** | CU-07 | `server/routes/adminRoutes.js`, `AdminPage.jsx` | Seed + validación API | Completado |
| **RF-03** | CU-07 | `server/services/alphabetService.js`, `adminRoutes.js` | CP-01 | Completado |
| **RF-04** | CU-07 | `server/routes/adminRoutes.js`, `seedData.js` | CP-01, CP-03 | Completado |
| **RF-05** | CU-01 | `server/routes/publicRoutes.js`, `CandidatosPage.jsx` | CP-03, CP-06 | Completado |
| **RF-06** | CU-03 | `server/routes/authRoutes.js`, `middleware/auth.js` | CP-06 | Completado |
| **RF-07** | CU-04 | `server/services/ballotRulesService.js`, `VotacionPage.jsx` | CP-03, CP-05 | Completado |
| **RF-08** | CU-04, CU-05 | `server/services/votingService.js`, `schema.sql` | CP-03, CP-04 | Completado |
| **RF-09** | CU-06 | `server/services/resultsService.js`, `ResultadosPage.jsx` | CP-02, CP-07 | Completado |
| **RF-10** | CU-06 | `server/routes/resultsRoutes.js`, `ResultadosPage.jsx` | CP-06 | Completado |
| **RF-11** | CU-02 | `server/routes/publicRoutes.js`, `SedesMesasPage.jsx` | CP-01 | Completado |
| **RF-12** | CU-09 | `server/services/votingService.js`, `scripts/simulate-8-mesas.js` | CP-07 | Completado |

---

## 2. Manual de Instalación y Ejecución (macOS y Windows)

### Prerrequisito único
- Tener instalado **Node.js 18 o superior** (descargable desde https://nodejs.org).

### Opción A — Inicio automático con un clic
- **En macOS:** Hacer doble clic en `iniciar-mac.command` (si macOS pide permiso la primera vez: clic derecho → *Abrir*).
- **En Windows:** Hacer doble clic en `iniciar-windows.bat`.

El lanzador instala dependencias si faltan, compila la interfaz web si hace falta, inicia el servidor en `http://localhost:3000` y abre el navegador automáticamente.

### Opción B — Inicio desde terminal (macOS / Windows)
```bash
npm install
npm run build
npm start
```
Luego abrir `http://localhost:3000`.

### Comandos útiles
- `npm test`: ejecuta todas las pruebas unitarias, funcionales, de seguridad, concurrencia y cuadratura de 8 mesas.
- `npm run simulate`: ejecuta la simulación determinística de 160 votos en las 8 mesas y muestra el reporte consolidado en consola.
- `npm run db:reset`: reinicia la base de datos de demostración a su estado inicial limpio.
- `npm run dev`: modo desarrollo con recarga en vivo (API en `:3000` y Vite en `:5173`).

---

## 3. Manual Rápido de Uso

### Credenciales de demostración precargadas
- **Administrador General:** usuario `admin` · clave `Admin2026!`
- **Operador de Mesa:** usuario `operador` · clave `Mesa2026!`
- **Votantes (32 estudiantes repartidos en las 8 mesas):** clave común `Voto2026!`
  - Sede Quito Mesa 1 (`A–C`): `1710000001` (Alvarado) a `1710000004`
  - Sede Quito Mesa 2 (`D–J`): `1710000005` a `1710000008`
  - Sede Quito Mesa 3 (`K–Q`): `1710000009` a `1710000012`
  - Sede Quito Mesa 4 (`R–Z`): `1710000013` a `1710000016`
  - Sede El Valle Mesa 1 (`A–C`): `1720000001` a `1720000004`
  - Sede El Valle Mesa 2 (`D–J`): `1720000005` a `1720000008`
  - Sede El Valle Mesa 3 (`K–Q`): `1720000009` a `1720000012`
  - Sede El Valle Mesa 4 (`R–Z`): `1720000013` a `1720000016`

---

## 4. Guion de Demostración para el Docente (T29–T31)

1. **Inicio y Sedes/Mesas (1 min):** Abrir `http://localhost:3000`, mostrar estado `ABIERTO` y usar el buscador *"Consulta tu mesa por apellido"* en Quito y El Valle para comprobar los rangos `A–C`, `D–J`, `K–Q`, `R–Z`.
2. **Presentación de Candidatos (1 min):** Entrar a **Candidatos**, mostrar las 4 listas (1 Presidente + 8 Directores cada una), propuestas, fotos y opciones de Blanco/Nulo.
3. **Votación Cruzada + Voto Secreto (2 min):** Iniciar sesión con el votante `1710000001` (`Voto2026!`), elegir Presidente de una lista y combinar 8 Directores de distintas listas, revisar resumen, confirmar y mostrar el **Comprobante de Participación** (destacando que no contiene la elección). Comprobar que al recargar o reintentar votar ya no lo permite (`1 votante, 1 voto`).
4. **Administración y Simulación de 8 Mesas (2 min):** Iniciar sesión como `admin` (`Admin2026!`), abrir **Administración**, ejecutar **"Ejecutar Simulación 8 Mesas"** (160 papeletas en Quito y El Valle), mostrar que los resultados preliminares tienen etiqueta `PRELIMINARES` y luego pulsar **"Cerrar y Publicar Resultados"**.
5. **Resultados Oficiales y Exportación (2 min):** Mostrar que con el proceso cerrado la presentación pública se bloquea y los **Resultados Oficiales** se habilitan para todos, filtrando por **Consolidado General**, **Sede Quito**, **Sede El Valle** y cada una de las **8 Mesas**. Descargar el **CSV** para Excel y ejecutar `npm test` en terminal para evidenciar las 7 baterías de prueba en verde.
