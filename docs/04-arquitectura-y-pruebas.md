# Fase 4 a 6 — Arquitectura, Seguridad, Simulación de 8 Mesas y Pruebas (T10–T27 · Hitos H04–H08)

---

## 1. Arquitectura en Capas (Alta Cohesión / Bajo Acoplamiento)

El proyecto adopta una **arquitectura Cliente-Servidor en Capas** multiplataforma (macOS y Windows):

```text
sistema-electoral-uce/
├── client/                  # Capa de Presentación (React 18 + Tailwind CSS + Recharts)
│   └── src/
│       ├── api/             # Cliente HTTP centralizado con manejo de JWT y descargas
│       ├── context/         # Estado global de sesión y proceso activo
│       ├── components/      # Barra de navegación y componentes comunes
│       └── pages/           # Inicio, Candidatos, Sedes/Mesas, Votación, Resultados, Admin
├── server/                  # Capa de Servicios y Persistencia (Node.js + Express)
│   ├── config/              # Variables de entorno y rutas portables
│   ├── db/                  # Esquema SQLite (schema.sql), wrapper ACID (sql.js) y seedData
│   ├── middleware/          # Autenticación JWT y control de acceso por roles (RBAC)
│   ├── services/            # Lógica de negocio pura (rangos alfabéticos, P-Specs, voto ACID, escrutinio)
│   └── routes/              # Controladores REST separados por dominio
├── scripts/                 # Utilidades CLI (seed, simulate-8-mesas, start-app multiplataforma)
├── tests/                   # Suite automatizada Vitest + Supertest (funcional, seguridad e integridad)
└── docs/                    # Documentación académica completa del cronograma (T01–T31)
```

### Decisiones Técnicas de Portabilidad (macOS y Windows)
- **Base de datos SQLite en WebAssembly (`sql.js`)**: evita por completo la compilación nativa de C/C++ (`node-gyp` / Visual Studio Build Tools en Windows o Xcode Command Line Tools en macOS). Persiste un archivo `.sqlite` estándar en disco (`data/electoral.sqlite`) mediante escritura atómica (`.tmp` + `renameSync`).
- **Avatares SVG embebidos**: la presentación de candidatos funciona 100 % sin depender de enlaces externos de internet.
- **CSV con BOM UTF-8 (`\uFEFF`) y saltos `\r\n`**: garantiza apertura directa con tildes correctas tanto en Microsoft Excel (Windows) como en Numbers/Excel (macOS).

---

## 2. Privacidad por Defecto y Seguridad Electoral

1. **Separación física del voto secreto:** `votos_anonimos` y `voto_directores_anonimos` no poseen clave foránea ni columna de `votante_id`, `cedula`, `codigo_comprobante` ni marca temporal exacta.
2. **Transacción atómica única (ACID):** `castSecretVote()` envuelve verificación de padrón/horario/mesa + validación de papeleta + inserción en urna anónima + inserción en `participacion_comprobantes` + actualización de `ha_votado = 1` en una única transacción `BEGIN TRANSACTION ... COMMIT` (con `ROLLBACK` ante cualquier error).
3. **Unicidad garantizada a nivel de motor SQL:** `UNIQUE(proceso_id, votante_id)` en `participacion_comprobantes` y `UNIQUE(voto_id, candidato_id)` en `voto_directores_anonimos`.
4. **RBAC estricto:** `VOTANTE`, `OPERADOR_MESA` y `ADMIN` verificados en middleware del servidor en cada endpoint.

---

## 3. Acta de Simulación Controlada de 8 Mesas (T23)

Se implementó el simulador determinístico (`npm run simulate` y botón en el Panel de Administración) que:
- Genera **160 papeletas reproducibles** (20 por cada una de las 8 mesas: 4 mesas en `Sede Quito` y 4 mesas en `Sede El Valle`).
- Combina **voto cruzado** entre las 4 listas, **votos en blanco** y **votos nulos** de forma independiente por dignidad.
- Calcula un **control independiente en memoria** fuera de SQL y lo contrasta contra el reporte consolidado del sistema (`computeResults`), verificando:
  - Total papeletas por mesa (8/8 coinciden).
  - Total por sede (`Quito` + `El Valle` = `Total General`).
  - Totales exactos para cada uno de los 4 candidatos a Presidente y 32 candidatos a Directores (0 discrepancias, superando el error `O01` del Excel de referencia).

---

## 4. Matriz de Pruebas Automatizadas (T24–T25)

Ejecutables en macOS y Windows con `npm test`:

| Caso | Categoría | Escenario Probado | Resultado Esperado |
| :--- | :--- | :--- | :--- |
| **CP-01** | Unitaria (`R03`) | Rangos `A–C`, `D–J`, `K–Q`, `R–Z` con tildes y `Ñ` | Asignación exacta de mesa; rechazo de solapamientos y huecos. |
| **CP-02** | Unitaria (`D04`) | Empate en 1.º lugar presidencial y en 8.º escaño de directores | Detección explícita `EMPATE_REQUIERE_DEFINICION` y `EMPATE_EN_CORTE_ESCANOS`. |
| **CP-03** | Funcional (`R01`, `D06`) | Voto cruzado (1 Pres. L1 + 8 Dir. de 4 listas) + segundo intento | `201 Created` con comprobante sin elecciones; segundo intento `409 Conflict`. |
| **CP-04** | Integridad (`T25`) | 3 solicitudes concurrentes simultáneas del mismo votante (`Promise.all`) | Exactamente un `201`, dos `409` y exactamente `1` registro en `votos_anonimos`. |
| **CP-05** | Casos límite (`T24`) | 2 presidentes, 5 directores, 9 directores y directores repetidos | Todos rechazados con `400`; rollback limpio (`0` votos guardados y `ha_votado = 0`). |
| **CP-06** | Seguridad (`T12`, `T25`) | Rol `VOTANTE` intenta cerrar proceso; público pide resultados con elección abierta; consulta presentación y votación tras cierre | RBAC `403`; resultados bloqueados mientras está abierto; presentación y voto bloqueados tras cierre; resultados oficiales habilitados tras cierre. |
| **CP-07** | Escrutinio (`T19`, `T20`, `T23`) | Simulación completa de 8 mesas (160 papeletas) contrastada contra control independiente | 0 discrepancias en los 36 candidatos, blancos, nulos, 8 mesas, 2 sedes y total general. |
