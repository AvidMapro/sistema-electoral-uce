# Sistema Electoral Universitario — Presentación, Votación Secreta y Escrutinio Consolidado

Aplicación web full-stack **multiplataforma (macOS y Windows)** desarrollada para la asignatura **Desarrollo de Sistemas de Información** (Universidad Central del Ecuador — Grupo #1), siguiendo íntegramente el cronograma `T01–T31` y los estándares IEEE 830, MoSCoW, DFD balanceado, DER normalizado, P-Specs y Privacidad por Defecto.

## Características Principales

- **Presentación de Candidatos:** Muestra las 4 listas precargadas (configurables), 1 Presidente y 8 Directores por lista, fotografías, propuestas programáticas y las opciones de **Voto en Blanco** y **Voto Nulo**. Disponible exclusivamente mientras el proceso electoral está abierto.
- **Sedes y 8 Mesas Alfabéticas:** **Sede Quito** y **Sede El Valle**, con **4 mesas por sede** (`A–C`, `D–J`, `K–Q`, `R–Z`) sin solapamientos ni huecos, asignación automática por apellido y buscador público de mesa.
- **Votación Secreta con Voto Cruzado:**
  - Autenticación de votantes contra padrón electoral (`cédula + clave`) y control estricto de horario y estado de mesa.
  - Selección de **1 Presidente** y **8 Directores** combinables libremente entre listas (o Blanco/Nulo independiente por dignidad).
  - **Transacción ACID única:** registra el voto en `votos_anonimos` (sin `votante_id`, cédula ni comprobante) y marca al votante como `"ya votó"` en la misma transacción, emitiendo un **Comprobante de Participación** imprimible.
  - Garantía **Un votante, un voto**, probada incluso ante envíos concurrentes simultáneos.
- **Escrutinio Consolidado y Exportación:**
  - Resultados filtrables por **Consolidado General (8 Mesas)**, **Sede Quito**, **Sede El Valle** y **Mesa individual (1–4)**.
  - Proclamación del Presidente ganador, los **8 escaños de Directores** y detección automática de empates.
  - Etiqueta diferenciada entre `RESULTADOS PRELIMINARES` (solo administrador) y `RESULTADOS OFICIALES — PROCESO CERRADO` (público).
  - Exportación a **CSV compatible con Excel (Windows y macOS)** y **JSON**, además de gráficos interactivos.
- **Simulación de 8 Mesas (`T23`):** Simulación determinística de 160 papeletas en las 8 mesas con verificación independiente de cuadratura exacta (corrigiendo el error de fórmulas `O01` detectado en `eLECCIONES.xlsx`).

---

## Instalación y Ejecución (macOS y Windows)

### Prerrequisito
- **Node.js 18 o superior** ([https://nodejs.org](https://nodejs.org)).  
  No requiere instalar compiladores C/C++ ni servidores externos de base de datos (usa SQLite embebido en WebAssembly).

### Inicio Rápido con Doble Clic
- **macOS:** doble clic en `iniciar-mac.command` *(primera vez: clic derecho → Abrir)*.
- **Windows:** doble clic en `iniciar-windows.bat`.

### Inicio desde Terminal (macOS / Windows)
```bash
npm install
npm run build
npm start
```
Abrir en el navegador: **http://localhost:3000**

---

## Credenciales de Demostración

| Rol | Usuario / Cédula | Contraseña | Detalle |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin` | `Admin2026!` | Configuración total, listas, mesas, padrón, simulación y cierre |
| **Operador de Mesa** | `operador` | `Mesa2026!` | Apertura/cierre de mesas, consulta de padrón y resultados preliminares |
| **Votante Quito M1 (`A–C`)** | `1710000001` | `Voto2026!` | Lucía Alvarado (`1710000001` a `1710000016` cubren las 4 mesas de Quito) |
| **Votante El Valle M1 (`A–C`)** | `1720000001` | `Voto2026!` | Camila Aguilar (`1720000001` a `1720000016` cubren las 4 mesas de El Valle) |

---

## Comandos Disponibles

```bash
npm start         # Compila (si falta dist/) e inicia el servidor en http://localhost:3000
npm run dev       # Modo desarrollo (API :3000 + Vite :5173)
npm run build     # Compila el frontend React para producción
npm test          # Ejecuta la suite completa de pruebas (funcionales, seguridad, concurrencia y 8 mesas)
npm run simulate  # Ejecuta la simulación de 8 mesas (160 papeletas) y verifica cuadratura
npm run db:reset  # Reinicia la base de datos a su estado inicial limpio
```

---

## Documentación del Cronograma (`docs/`)

- **[Presentación del Proyecto (.pptx — 11 diapositivas)](docs/Presentacion_Proyecto_Electoral_UCE.pptx)** · **[Guion de Exposición para 4 Integrantes (.pdf)](docs/Guion_Exposicion_Grupo1_UCE_voto.pdf)**
- **[SRS Formal — Especificación de Requerimientos de Software (IEEE Std 830-1998 / ISO/IEC/IEEE 29148:2018)](docs/SRS_IEEE830_Sistema_Electoral_UCE.md)** · **[Descargar en Word (.docx)](docs/SRS_IEEE830_Sistema_Electoral_UCE.docx)**
- [01 — Diagnóstico inicial, Acta de alcance y Catálogo de reglas (T01–T03)](docs/01-diagnostico-alcance-reglas.md)
- [02 — Resumen ejecutivo SRS y Priorización MoSCoW (T04–T05)](docs/02-srs-ieee830-moscow.md)
- [03 — Casos de Uso, DFD Balanceado, DER, Diccionario de Datos y P-Specs (T06–T09)](docs/03-modelamiento-dfd-der-pspecs.md)
- [04 — Arquitectura, Seguridad, Simulación de 8 Mesas y Pruebas (T10–T27)](docs/04-arquitectura-y-pruebas.md)
- [05 — Matriz de Trazabilidad, Manual de Usuario y Guion de Demostración (T28–T31)](docs/05-matriz-trazabilidad-y-manual.md)
- [DESIGN.md — Sistema visual y reglas de diseño](DESIGN.md)
