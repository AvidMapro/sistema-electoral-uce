# Fase 1 — Diagnóstico Inicial, Acta de Alcance y Catálogo de Reglas Electorales (T01–T03 · Hito H01)

**Proyecto:** Sistema Web de Presentación de Candidatos, Votación Secreta y Escrutinio Consolidado  
**Asignatura:** Desarrollo de Sistemas de Información — Universidad Central del Ecuador (UCE)  
**Equipo:** Grupo #1 (Erick Cuji, Anthony Manangón, Gabriela Quiroz, Zamir Villalba)  

---

## 1. Diagnóstico Inicial (T01)

A partir del análisis del archivo de referencia `eLECCIONES.xlsx`, la transcripción de la reunión de levantamiento (`Transcripción_del_Audio.md`) y el cronograma del proyecto (`Cronograma_Proyecto_Electoral.xlsx`), se identificaron los elementos estructurales del proceso electoral y un hallazgo crítico de calidad de datos:

1. **Dignidades a elegir:** 1 Presidente y 8 Directores por elección.
2. **Estructura de listas:** 4 listas de referencia (`Lista 1` a `Lista 4`), cada una integrada por 1 Presidente (`CARLOS`, `MARIA`, `LUIS`, `DIEGO`) y 8 Directores (`D1–D8`, `A1–A8`, `B1–B8`, `E1–E8`), con posibilidad de configurar más listas desde administración.
3. **Distribución territorial:** 2 sedes (**Sede Quito** y **Sede El Valle**) con **4 mesas por sede** (**8 mesas totales**) distribuidas por rangos alfabéticos de apellidos.
4. **Hallazgo crítico `O01` en el Excel de referencia (`eLECCIONES.xlsx`):**
   - En las hojas `Sede Quito` y `Sede El Valle`, los totales por mesa para Lista 3 y Lista 4 tienen rangos `SUM` desplazados (por ejemplo, en Mesa 1 `E46` suma `E18:E25` en lugar de `E25:E32`, y `E47` suma `E19:E26` en lugar de `E33:E40`). El mismo desplazamiento se repite en las 4 mesas.
   - La hoja `Sede El Valle` contiene rótulos mezclados (`Sede Amaguaña` y un rótulo copiado `Sede Quito` en la celda `G100`).
   - **Decisión técnica:** `eLECCIONES.xlsx` se utiliza únicamente como referencia estructural; todas las sumas del sistema se calculan desde la base de datos relacional y se verifican contra controles independientes automatizados (`T23`).

---

## 2. Acta de Alcance y Modalidad Acordada (T02)

### Modalidad principal (`D01`)
Se implementa **Votación Directa en Pantalla con Escrutinio Automático Consolidado por Mesa y Sede**, cubriendo el flujo completo del proceso electoral universitario:
- **Incluido en la versión 1.0 (MVP completo):**
  1. **Presentación de candidatos:** Listas, integrantes, fotografías, número de lista, propuestas, y explicación de voto en blanco y voto nulo. Disponible únicamente mientras el proceso esté abierto.
  2. **Administración electoral:** Configuración del proceso, horario de apertura y cierre, gestión de listas y candidatos, gestión de sedes y 8 mesas alfabéticas, administración de padrón electoral y auditoría.
  3. **Acceso y roles:** Autenticación diferenciada para `VOTANTE`, `OPERADOR_MESA` y `ADMIN`.
  4. **Cabina de votación secreta:** Verificación de padrón y horario, selección con **voto cruzado** (`1 Presidente + 8 Directores`), confirmación explícita, persistencia atómica (ACID) separando identidad del voto, control `1 votante = 1 voto` y emisión de comprobante sin vínculo con la preferencia.
  5. **Escrutinio, consolidación y exportación:** Resultados por mesa (8 mesas), por sede (Quito y El Valle) y consolidado general; detección de ganador presidencial, 8 escaños de directores y empates; exportación a CSV (Excel) y JSON; diferenciación explícita entre resultados preliminares y oficiales cerrados.
  6. **Simulación reproducible de las 8 mesas (`T23`):** Herramienta integrada para demostrar cuadratura exacta en ambas sedes.
- **Excluido explícitamente (`S07`):**
  - Biometría, blockchain, reconocimiento facial, pasarelas SMS/correo externas y despliegue electoral real en producción pública.

---

## 3. Catálogo de Reglas Electorales (T03)

| ID | Regla | Decisión Implementada | Ejemplo Válido | Ejemplo Inválido / Manejo |
| :--- | :--- | :--- | :--- | :--- |
| **R01** | Dignidades y voto cruzado | `1 Presidente` y `8 Directores`; el votante puede mezclar candidatos de diferentes listas. | Presidente de Lista 1 + 3 directores de Lista 1, 2 de Lista 2, 2 de Lista 3 y 1 de Lista 4. | Seleccionar 2 presidentes (rechazado con mensaje claro o marcado como Nulo). |
| **R02** | Listas configurables | 4 listas precargadas (1 Pres. + 8 Dir. c/u); el administrador puede añadir/editar listas. | Lista 5 con 1 presidente y hasta 8 directores. | Intentar registrar 2 presidentes o un 9.º director en la misma lista (bloqueado `409`). |
| **R03** | Sedes y 8 mesas alfabéticas | 2 sedes × 4 mesas con rangos completos A–Z, contiguos y sin solapamientos: `A–C`, `D–J`, `K–Q`, `R–Z`. | Apellido `Manangón` en Quito → `Sede Quito · Mesa 3 (K–Q)`. | Rangos `A–D` y `D–Z` (solapamiento rechazado) o `A–C` y `E–Z` (falta `D`, rechazado). |
| **D02** | Regla de Directores | Exige exactamente **8 directores distintos** para voto válido (según transcripción: *"en definitiva tienen que haber ocho directores"*), o Voto en Blanco / Voto Nulo. | 8 directores distintos de 1 o varias listas; o `BLANCO`; o `NULO`. | 5 directores, 9 directores o un director repetido dos veces (rechazado `400` sin guardar parciales). |
| **D03** | Blancos y Nulos | Independientes por dignidad (`PRESIDENTE` aparte de `DIRECTORES`). | Presidente `VALIDO` (Lista 2) + Directores `BLANCO`. | Asignar candidato junto con estado `BLANCO`/`NULO` (el servidor limpia toda referencia a candidato). |
| **D04** | Ganadores y empates | Presidente: mayoría simple consolidada (8 mesas). Directores: top 8 por votación individual consolidada. Empates se marcan explícitamente. | 1.º Presidente con 60 votos > 2.º con 45 → `GANADOR_DEFINIDO`. | Dos presidentes con 50 votos → `EMPATE_REQUIERE_DEFINICION`; empate en 8.º director → `EMPATE_EN_CORTE_ESCANOS`. |
| **D05** | Nombre oficial segunda sede | Se unifica como **Sede El Valle** (código `EL_VALLE`), conservando en dirección la referencia *El Valle / Amaguaña*. | Reportes y tablas usan `Sede Quito` y `Sede El Valle`. | Rótulos inconsistentes (`Amaguaña` / `Quito` cruzados como en el Excel antiguo). |
| **D06** | Padrón, participación única y voto secreto | Autenticación con cédula + clave (bcrypt). `votos_anonimos` no tiene FK a `padron_votantes` ni a `participacion_comprobantes`. Transacción SQL única. | Emisión genera comprobante `UCE-XXXX-XXXX-XXXX` y bloquea segundo intento (`409`). | Reenvío simultáneo o segundo acceso intentando votar de nuevo (bloqueado atómicamente). |
