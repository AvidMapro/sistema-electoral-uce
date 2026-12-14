# Fase 2 — Resumen Ejecutivo SRS y Priorización MoSCoW (T04–T05 · Hito H02)

> **Documento formal completo:** Para la especificación integral bajo el estándar **IEEE Std 830-1998 / ISO/IEC/IEEE 29148:2018** (Portada, Secciones 1–4, Interfaces Externas, RF-01 a RF-15, RNF del Producto/Organización/Externos, Sistemas Críticos, Casos de Uso, Gestión de Cambios y Matriz de Trazabilidad), consultar **[SRS_IEEE830_Sistema_Electoral_UCE.md](SRS_IEEE830_Sistema_Electoral_UCE.md)**.

---

## 1. Requerimientos Funcionales (RF)

Redactados bajo el estándar académico `El sistema debe + verbo + objeto + condición`:

| ID | Módulo | Especificación del Requerimiento | Criterio de Aceptación (Dado / Cuando / Entonces) | Prioridad MoSCoW |
| :--- | :--- | :--- | :--- | :--- |
| **RF-01** | Administración | El sistema debe permitir al administrador configurar el proceso electoral (nombre, fecha/hora de inicio y cierre, estado `CONFIGURACION`/`ABIERTO`/`CERRADO` y cupos de directores) validando que la fecha de cierre sea posterior a la de inicio. | Dado un admin autenticado, cuando guarda fechas válidas y estado `ABIERTO`, entonces el proceso queda habilitado para presentación y votación. | **Must** |
| **RF-02** | Listas y Candidatos | El sistema debe permitir al administrador crear y editar listas y sus candidatos (máximo 1 presidente y 8 directores por lista) validando campos obligatorios y unicidad de número de lista. | Dado un admin autenticado, cuando intenta agregar un segundo presidente a una lista existente, entonces el sistema rechaza la operación con error `409`. | **Must** |
| **RF-03** | Sedes y Mesas | El sistema debe gestionar las sedes Quito y El Valle con 4 mesas cada una (8 mesas) validando que los rangos alfabéticos cubran A–Z de forma contigua y sin solapamiento. | Dado un admin editando rangos de mesas, cuando introduce rangos con solapamiento o huecos, entonces el sistema bloquea el guardado e indica el conflicto exacto. | **Must** |
| **RF-04** | Padrón Electoral | El sistema debe permitir registrar votantes habilitados en el padrón y asignar automáticamente su mesa según su sede y la inicial de su primer apellido. | Dado un votante con apellido `Alvarado` en `Sede Quito`, cuando se registra en el padrón, entonces queda asignado a `Mesa 1 (A–C)`. | **Must** |
| **RF-05** | Presentación | El sistema debe mostrar a los usuarios las listas, candidatos, fotografías, propuestas y opciones de voto en blanco y voto nulo únicamente mientras el proceso electoral esté abierto dentro de horario. | Dado un proceso en estado `CERRADO`, cuando un usuario no administrativo consulta `/api/presentacion/candidatos`, entonces el sistema responde `403`. | **Must** |
| **RF-06** | Autenticación y Roles | El sistema debe autenticar a votantes (cédula y clave) y administradores/operadores (usuario y contraseña) restringiendo cada operación según el rol asignado. | Dado un usuario con rol `VOTANTE`, cuando intenta invocar una ruta `/api/admin/*`, entonces el sistema deniega el acceso con `403`. | **Must** |
| **RF-07** | Votación Cruzada | El sistema debe permitir al votante habilitado seleccionar 1 Presidente (o Blanco/Nulo) y exactamente 8 Directores distintos entre una o varias listas (o Blanco/Nulo) con pantalla de confirmación previa. | Dado un votante habilitado, cuando selecciona 1 presidente de Lista 1 y 8 directores de 4 listas distintas y confirma, entonces el voto es aceptado. | **Must** |
| **RF-08** | Voto Único y Secreto | El sistema debe registrar el voto en la urna anónima y marcar la participación del votante dentro de una sola transacción atómica, emitiendo un comprobante sin vínculo alguno con su elección. | Dado un votante que ya emitió su voto, cuando intenta votar nuevamente (incluso en solicitudes concurrentes), entonces el sistema rechaza el intento con `409` y mantiene exactamente 1 voto en urna. | **Must** |
| **RF-09** | Escrutinio por Mesa y Consolidado | El sistema debe calcular resultados por mesa (8 mesas), por sede (Quito y El Valle) y consolidado general separando válidos, blancos y nulos por dignidad, y determinando ganador presidencial, 8 escaños de directores y empates. | Dado un conjunto de votos distribuidos en las 8 mesas, cuando se consulta el escrutinio, entonces la suma de cada candidato en las 8 mesas coincide exactamente con el consolidado general. | **Must** |
| **RF-10** | Control de Visibilidad y Exportación | El sistema debe restringir resultados al público hasta el cierre oficial, distinguir resultados preliminares (admin) de oficiales (cerrado) y exportar reportes en CSV (Excel) y JSON. | Dado un proceso `ABIERTO`, cuando un usuario público solicita resultados recibe `403`; cuando el proceso pasa a `CERRADO`, recibe los resultados oficiales y puede exportar CSV/JSON. | **Should** |
| **RF-11** | Consulta de Mesa | El sistema debe ofrecer un buscador público de mesa por sede y apellido sin requerir inicio de sesión. | Dado un usuario ingresando `Quito` y `Quiroz`, entonces el sistema informa `Sede Quito — Mesa 3 (K–Q)`. | **Should** |
| **RF-12** | Simulación y Auditoría | El sistema debe permitir al administrador ejecutar una simulación reproducible de las 8 mesas con verificación de cuadratura y consultar la bitácora administrativa. | Dado un admin ejecutando la simulación, entonces se generan 160 papeletas en las 8 mesas con `cuadra_exacto = true`. | **Could** |

---

## 2. Requerimientos No Funcionales (RNF) Medibles

| ID | Categoría | Especificación Medible |
| :--- | :--- | :--- |
| **RNF-01** | Seguridad y Privacidad por Defecto | Las contraseñas deben almacenarse con `bcrypt` (factor 10) y sesiones firmadas con JWT (`HS256`, expiración 8h). Las tablas `votos_anonimos` y `voto_directores_anonimos` no deben contener columnas ni claves foráneas que identifiquen al votante. |
| **RNF-02** | Integridad Transaccional | El 100 % de las emisiones de voto deben ejecutarse en una transacción SQLite ACID (`BEGIN ... COMMIT / ROLLBACK`), garantizando 0 votos parciales y 0 votos duplicados bajo solicitudes concurrentes. |
| **RNF-03** | Portabilidad Multiplataforma | El sistema debe instalarse y ejecutarse sin compilación nativa de C/C++ en **macOS** (Apple Silicon / Intel) y **Windows 10/11** usando únicamente Node.js >= 18 y SQLite WebAssembly (`sql.js`). |
| **RNF-04** | Rendimiento | El tiempo de respuesta de autenticación, emisión de voto y cálculo de escrutinio consolidado para 8 mesas debe ser inferior a **300 ms** en entorno local estándar. |
| **RNF-05** | Usabilidad y Accesibilidad | La interfaz debe presentar pasos guiados (1. Presidente → 2. Directores → 3. Confirmar), mensajes de error explícitos y contraste de texto compatible con WCAG AA. |

---

## 3. Restricciones de Sistemas Críticos (Lo que el sistema JAMÁS debe permitir)

Siguiendo la metodología de sistemas críticos (*Safety & Security*, Semana 8):
1. **Jamás** permitir que un votante emita más de un voto en un proceso electoral.
2. **Jamás** almacenar el `votante_id`, `cedula` o `codigo_comprobante` dentro de la tabla de votos ni incluir la elección del votante en el comprobante o la auditoría.
3. **Jamás** aceptar un voto fuera del horario vigente, con proceso cerrado o en una mesa cerrada.
4. **Jamás** guardar una papeleta con 2 presidentes, directores repetidos o conteos parciales tras un error de validación.
5. **Jamás** permitir que un votante o usuario no autenticado modifique listas, mesas, padrón o estado del proceso.

---

## 4. Priorización MoSCoW (Resumen)

- **Must Have:** RF-01 a RF-09, RNF-01 a RNF-03 (núcleo electoral completo).
- **Should Have:** RF-10, RF-11, RNF-04, RNF-05 (exportación CSV/JSON, buscador de mesa, gráficos).
- **Could Have:** RF-12 (simulador interactivo de 8 mesas y bitácora de auditoría).
- **Won't Have (v1.0):** Biometría, blockchain, firma electrónica externa y notificaciones SMS.
