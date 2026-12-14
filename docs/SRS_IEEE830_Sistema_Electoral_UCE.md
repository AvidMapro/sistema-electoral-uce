# Especificación de Requerimientos de Software (SRS)

## Sistema Web para la Presentación de Candidatos, Votación Secreta y Escrutinio Consolidado (`UCE:voto`)

**Estándares de referencia:** IEEE Std 830-1998 (*Recommended Practice for Software Requirements Specifications*) e ISO/IEC/IEEE 29148:2018 (*Systems and software engineering — Life cycle processes — Requirements engineering*).

---

### Ficha de Control del Documento

| Campo | Detalle |
| :--- | :--- |
| **Institución** | Universidad Central del Ecuador (UCE) |
| **Facultad / Carrera** | Facultad de Ingeniería y Ciencias Aplicadas — Sistemas de Información |
| **Asignatura** | Desarrollo de Sistemas de Información |
| **Nombre del Proyecto** | Sistema Web para la Presentación de Candidatos, Votación Secreta y Escrutinio Consolidado (`UCE:voto`) |
| **Autores (Grupo #1)** | Erick Cuji, Anthony Manangón, Gabriela Quiroz, Zamir Villalba |
| **Versión del Documento** | `1.0` (Línea Base Aprobada) |
| **Fecha de Emisión** | 14 de diciembre de 2026 |
| **Repositorio Oficial** | `https://github.com/AvidMapro/sistema-electoral-uce` |
| **Estado** | Completo, implementado y verificado (`8/8` pruebas automatizadas) |

### Historial de Revisiones

| Versión | Fecha | Autor(es) | Descripción del Cambio |
| :--- | :--- | :--- | :--- |
| `0.1` | 12/12/2026 | Grupo #1 | Diagnóstico inicial (`T01`), análisis de `eLECCIONES.xlsx` (hallazgo `O01`) y transcripción de reunión. |
| `0.2` | 13/12/2026 | Grupo #1 | Definición de alcance (`T02`), catálogo de reglas electorales (`T03`) y priorización MoSCoW (`T05`). |
| `1.0` | 14/12/2026 | Grupo #1 | Consolidación formal del documento SRS bajo estructura completa IEEE Std 830-1998 / ISO/IEC/IEEE 29148:2018 con trazabilidad verificada contra implementación y pruebas. |

---

### Tabla de Contenidos

1. [Introducción](#1-introducción)
   - [1.1 Propósito](#11-propósito)
   - [1.2 Alcance del Producto](#12-alcance-del-producto)
   - [1.3 Definiciones, Acrónimos y Abreviaturas](#13-definiciones-acrónimos-y-abreviaturas)
   - [1.4 Referencias](#14-referencias)
   - [1.5 Visión General del Documento](#15-visión-general-del-documento)
2. [Descripción General](#2-descripción-general)
   - [2.1 Perspectiva del Producto](#21-perspectiva-del-producto)
   - [2.2 Funciones del Producto](#22-funciones-del-producto)
   - [2.3 Características de los Usuarios y Mapa de Interesados](#23-características-de-los-usuarios-y-mapa-de-interesados)
   - [2.4 Restricciones Generales](#24-restricciones-generales)
   - [2.5 Supuestos y Dependencias](#25-supuestos-y-dependencias)
   - [2.6 Distribución de Requerimientos (Alcance v1.0 vs. Evolución Futura)](#26-distribución-de-requerimientos-alcance-v10-vs-evolución-futura)
3. [Requerimientos Específicos](#3-requerimientos-específicos)
   - [3.1 Requerimientos de Interfaces Externas](#31-requerimientos-de-interfaces-externas)
   - [3.2 Requerimientos de Usuario y Requerimientos Funcionales del Sistema (RF)](#32-requerimientos-de-usuario-y-requerimientos-funcionales-del-sistema-rf)
   - [3.3 Requerimientos No Funcionales (RNF)](#33-requerimientos-no-funcionales-rnf)
   - [3.4 Requerimientos para Sistemas Críticos (*Safety* y *Security*)](#34-requerimientos-para-sistemas-críticos-safety-y-security)
   - [3.5 Requerimientos de Datos Lógicos e Integridad Referencial](#35-requerimientos-de-datos-lógicos-e-integridad-referencial)
   - [3.6 Modelado de Casos de Uso, Validación y Gestión de Cambios](#36-modelado-de-casos-de-uso-validación-y-gestión-de-cambios)
4. [Apéndices](#4-apéndices)
   - [Apéndice A — Priorización MoSCoW e Historias de Usuario](#apéndice-a--priorización-moscow-e-historias-de-usuario)
   - [Apéndice B — Matriz de Trazabilidad de Requerimientos](#apéndice-b--matriz-de-trazabilidad-de-requerimientos)
   - [Apéndice C — Catálogo de Decisiones y Reglas Electorales Resueltas](#apéndice-c--catálogo-de-decisiones-y-reglas-electorales-resueltas)

---

## 1. Introducción

### 1.1 Propósito

El presente documento de Especificación de Requerimientos de Software (SRS) define de manera formal, exhaustiva, inequívoca y verificable los servicios, reglas de negocio, interfaces externas y restricciones de calidad del sistema **`UCE:voto` — Sistema Web para la Presentación de Candidatos, Votación Secreta y Escrutinio Consolidado**.

Conforme a los principios de Ingeniería de Requerimientos (Sommerville, 2016; Gómez), este SRS constituye el **contrato técnico** y la **única fuente de verdad** para:
- **El docente y evaluadores académicos:** validar que la solución cubre fielmente el proceso electoral universitario levantado en la reunión inicial y en la hoja de referencia `eLECCIONES.xlsx`.
- **El equipo de desarrollo:** implementar con precisión la arquitectura, base de datos, reglas de voto cruzado, transaccionalidad ACID y controles de acceso.
- **El equipo de pruebas y aseguramiento de calidad (QA):** derivar casos de prueba funcionales, de seguridad, concurrencia y cuadratura de escrutinio.

### 1.2 Alcance del Producto

`UCE:voto` es una aplicación web multiplataforma (ejecutable localmente en **macOS** y **Windows**) diseñada para gestionar íntegramente un proceso electoral universitario con las siguientes capacidades y límites:

**Objetivos y beneficios principales:**
1. **Presentar de forma transparente la oferta electoral:** mostrar listas, candidatos (1 Presidente y 8 Directores por lista), fotografías, propuestas y opciones reglamentarias de **Voto en Blanco** y **Voto Nulo**, restringiendo su visibilidad al horario abierto del proceso.
2. **Organizar el padrón en dos sedes y ocho mesas alfabéticas:** distribuir a los votantes entre **Sede Quito** y **Sede El Valle** con 4 mesas por sede (`A–C`, `D–J`, `K–Q`, `R–Z`) sin solapamientos ni huecos.
3. **Garantizar sufragio válido, único y secreto:** permitir **voto cruzado** entre diferentes listas (`1 Presidente + 8 Directores`), validar la papeleta en servidor, ejecutar el registro del voto anónimo y la marca de participación dentro de una única transacción atómica (ACID) y emitir un comprobante sin vínculo alguno con la elección.
4. **Consolidar el escrutinio sin errores aritméticos:** calcular totales por mesa (8 mesas), por sede (2 sedes) y consolidado general, superando las deficiencias detectadas en el archivo histórico `eLECCIONES.xlsx` (hallazgo `O01`: rangos `SUM` desplazados en Lista 3 y Lista 4 en las cuatro mesas y rótulos cruzados entre Quito y Amaguaña/El Valle), con proclamación de ganadores, detección explícita de empates y exportación a CSV (Excel) y JSON.

**Fuera del alcance de la versión 1.0 (`S07`):**
- Autenticación biométrica, firma electrónica certificada externa, blockchain o notificaciones masivas por SMS/correo SMTP.
- Operación electoral vinculante en infraestructura productiva pública de alta escala (alcance académico con datos ficticios reproducibles y simulación controlada de las 8 mesas).

### 1.3 Definiciones, Acrónimos y Abreviaturas

| Término / Acrónimo | Definición |
| :--- | :--- |
| **ACID** | Propiedades de atomicidad, consistencia, aislamiento y durabilidad aplicadas a la transacción de registro de voto y marca de participación. |
| **Comprobante de Participación** | Documento/código único (`UCE-XXXX-XXXX-XXXX`) que certifica que un votante ejerció su derecho sin almacenar ni revelar por quién votó. |
| **Dignidad** | Cargo sujeto a elección popular dentro del proceso. En este sistema existen dos dignidades: `PRESIDENTE` (1 cupo) y `DIRECTOR` (8 cupos). |
| **Escaño** | Cada una de las 8 plazas de Director asignadas a los candidatos con mayor votación individual consolidada en las 8 mesas. |
| **IEEE 830 / ISO 29148** | Estándares internacionales de ingeniería de software que estructuran la redacción y validación de especificaciones de requerimientos. |
| **JWT** | *JSON Web Token*. Mecanismo firmado (`HS256`) empleado para mantener sesiones autenticadas y autorizar roles en la API REST. |
| **Lista** | Agrupación estudiantil participante identificada por un número único, siglas, nombre, eslogan, propuestas, 1 Presidente y hasta 8 Directores. |
| **Mesa Electoral** | Subdivisión operativa dentro de una sede definida por un rango contiguo de iniciales del primer apellido (`A–C`, `D–J`, `K–Q`, `R–Z`). |
| **MoSCoW** | Técnica de priorización de requerimientos: *Must* (obligatorio), *Should* (importante), *Could* (deseable) y *Won't* (excluido en esta versión). |
| **Padrón Electoral** | Registro oficial de estudiantes autorizados para sufragar, con asignación de sede, mesa y bandera booleana de participación (`ha_votado`). |
| **RBAC** | *Role-Based Access Control*. Control de acceso basado en roles (`VOTANTE`, `OPERADOR_MESA`, `ADMIN`). |
| **RF / RNF** | Requerimiento Funcional / Requerimiento No Funcional. |
| **Sede** | Campus o recinto electoral oficial. El sistema opera con dos sedes: **Sede Quito** (`QUITO`) y **Sede El Valle** (`EL_VALLE`). |
| **Urna Anónima** | Conjunto de tablas (`votos_anonimos` y `voto_directores_anonimos`) diseñadas físicamente sin referencia alguna a la identidad del votante. |
| **Voto Cruzado** | Modalidad de sufragio en la que el elector puede elegir al Presidente de una lista y combinar sus 8 Directores libremente entre varias listas. |

### 1.4 Referencias

1. **IEEE.** (1998). *IEEE Std 830-1998: IEEE Recommended Practice for Software Requirements Specifications*. Institute of Electrical and Electronics Engineers.
2. **ISO/IEC/IEEE.** (2018). *ISO/IEC/IEEE 29148:2018 — Systems and software engineering — Life cycle processes — Requirements engineering*.
3. **Sommerville, I.** (2016). *Software Engineering* (10.ª ed.). Pearson Education.
4. **Gómez.** Material de cátedra *Desarrollo de Sistemas de Información* — Análisis y Determinación de Requerimientos (UCE, Semanas 8, 9, 10 y 11).
5. **Fuentes del proyecto:** `Transcripción_del_Audio.md` (levantamiento de reglas de dignidades, mesas y totalización), `eLECCIONES.xlsx` (estructura de referencia de 4 listas y 8 mesas) y `Cronograma_Proyecto_Electoral.xlsx` (`T01–T31`, `H01–H10`).
6. **Documentación complementaria del repositorio:** `docs/01-diagnostico-alcance-reglas.md`, `docs/03-modelamiento-dfd-der-pspecs.md`, `docs/04-arquitectura-y-pruebas.md`, `docs/05-matriz-trazabilidad-y-manual.md` y `DESIGN.md`.

### 1.5 Visión General del Documento

- La **Sección 2** describe el contexto del producto, su arquitectura general, sus usuarios, restricciones, supuestos y distribución de alcance.
- La **Sección 3** especifica formalmente las interfaces externas, los requerimientos de usuario y del sistema (funcionales), los requerimientos no funcionales medibles, las restricciones de sistemas críticos (*Safety* y *Security*), los requerimientos de datos, los casos de uso, la validación y el control de cambios.
- La **Sección 4 (Apéndices)** presenta el backlog priorizado con MoSCoW e historias de usuario, la Matriz de Trazabilidad completa y el catálogo de decisiones electorales.

---

## 2. Descripción General

### 2.1 Perspectiva del Producto

`UCE:voto` es un sistema web autocontenido de arquitectura **Cliente-Servidor en Capas** que opera localmente en un único servicio HTTP (`http://localhost:3000`) tanto en **macOS** como en **Windows**, sin depender de motores de base de datos externos ni compilación nativa.

```mermaid
flowchart LR
    PUB["Público / Estudiante"] -->|"HTTP/JSON (Navegador Web)"| UI["Capa de Presentación (React 18 + Vite)"]
    VOT["Votante Empadronado"] -->|"Autenticación + Papeleta"| UI
    ADM["Administrador / Operador"] -->|"Configuración + Cierre + Reportes"| UI
    UI -->|"REST API + JWT Bearer"| API["Capa de Servicios y Controladores (Node.js + Express)"]
    API -->|"Reglas P-Specs + Transacción ACID"| DB[("Persistencia SQLite WASM (data/electoral.sqlite)")]
    API -->|"Exportación"| EXP["Archivos CSV (UTF-8 BOM) / JSON"]
```

- **Separación modular (alta cohesión y bajo acoplamiento):**
  - *Capa de presentación (`client/`):* SPA React 18 estilizada con Tailwind CSS y gráficos Recharts, compilada en `dist/` y servida directamente por Express.
  - *Capa de controladores (`server/routes/`):* módulos REST independientes para autenticación, consulta pública, votación, resultados y administración.
  - *Capa de dominio (`server/services/`):* servicios puros para rangos alfabéticos (`alphabetService.js`), validación de papeleta y empates (`ballotRulesService.js`), emisión atómica secreta y simulación (`votingService.js`), y escrutinio/exportación (`resultsService.js`).
  - *Capa de datos (`server/db/`):* motor SQLite 3 en WebAssembly (`sql.js`) con claves foráneas activas (`PRAGMA foreign_keys = ON`) y persistencia atómica en disco (`.tmp` + renombrado atómico).

### 2.2 Funciones del Producto

El sistema agrupa sus capacidades en seis módulos integrados:

| Módulo | Resumen Funcional |
| :--- | :--- |
| **M1. Presentación de Candidatos** | Visualización de listas, candidatos (Presidente y Directores), avatares, propuestas y explicación de Voto en Blanco y Voto Nulo; disponible únicamente mientras el proceso electoral esté abierto dentro de horario. |
| **M2. Sedes y 8 Mesas Alfabéticas** | Gestión y consulta pública de Sede Quito y Sede El Valle con 4 mesas cada una (`A–C`, `D–J`, `K–Q`, `R–Z`), validación sin huecos ni solapamientos y buscador interactivo de mesa por apellido. |
| **M3. Acceso, Padrón y Roles (RBAC)** | Autenticación con cédula y clave para votantes, y usuario/contraseña para administradores y operadores; control de habilitación y asignación automática de mesa por apellido. |
| **M4. Cabina de Votación Secreta** | Flujo guiado en 3 pasos (1. Presidente → 2. Directores con voto cruzado → 3. Confirmación), validación estricta en servidor, persistencia ACID desvinculada de la identidad, bloqueo de doble voto y emisión de comprobante imprimible. |
| **M5. Escrutinio, Consolidación y Exportación** | Conteo por mesa (8 mesas), por sede (2 sedes) y consolidado general; separación de válidos, blancos y nulos por dignidad; proclamación de Presidente y 8 escaños de Directores; detección de empates; etiqueta `PRELIMINAR` vs. `OFICIAL`; exportación CSV y JSON. |
| **M6. Administración, Simulación y Auditoría** | Configuración de fechas/horarios, apertura y cierre de proceso y mesas, CRUD de listas/candidatos/padrón, simulador determinístico de 8 mesas (160 papeletas con cuadratura verificada) y bitácora administrativa sin preferencias de voto. |

### 2.3 Características de los Usuarios y Mapa de Interesados

| Actor / Interesado | Rol en el Sistema | Nivel Técnico | Responsabilidades y Permisos |
| :--- | :--- | :--- | :--- |
| **Público / Visitante** | No autenticado | Básico | Consultar estado del proceso, buscar mesa por apellido, consultar candidatos (solo si está abierto) y consultar/exportar resultados (solo si está cerrado). |
| **Votante (Estudiante)** | `VOTANTE` | Básico | Autenticarse con cédula y clave, revisar candidaturas, emitir un único voto secreto en su mesa asignada dentro del horario abierto y descargar/imprimir su comprobante. |
| **Operador de Mesa** | `OPERADOR_MESA` | Intermedio | Abrir o cerrar mesas individuales, consultar el estado de participación del padrón (sin ver elecciones) y supervisar resultados preliminares. |
| **Administrador Electoral** | `ADMIN` | Avanzado | Control total: configurar elección y horarios, abrir/cerrar jornada, gestionar listas, candidatos, rangos de mesas y padrón, ejecutar simulación de 8 mesas, reiniciar entorno demo y consultar auditoría. |
| **Docente / Evaluador** | Stakeholder externo | Avanzado | Validar cumplimiento de requerimientos, reglas electorales, secreto del voto, cuadratura de 8 mesas y estándares IEEE 830 / UCE. |

### 2.4 Restricciones Generales

1. **Portabilidad macOS y Windows (`RNF-03`):** Debe ejecutarse en ambos sistemas operativos únicamente con Node.js `>= 18.0.0`, prohibiéndose dependencias nativas C/C++ que exijan compiladores del sistema operativo.
2. **Privacidad por defecto y minimización de datos:** Las tablas de votos no pueden almacenar datos personales ni claves foráneas hacia el padrón o los comprobantes.
3. **Control estricto de horario:** Ninguna operación de votación ni consulta pública de candidaturas puede ejecutarse fuera del intervalo `[fecha_inicio, fecha_fin]` o cuando el estado sea distinto de `ABIERTO`.
4. **Unicidad de voto:** El sistema debe garantizar `1 votante = 1 voto` tanto a nivel lógico (transacción) como a nivel de restricción SQL (`UNIQUE`).
5. **Independencia de conectividad externa:** Los avatares de candidatos se generan como SVG embebidos para evitar recursos rotos en entornos sin internet durante la exposición.

### 2.5 Supuestos y Dependencias

- **S01 (Entorno académico):** La primera versión opera en entorno local o red académica controlada con datos ficticios de demostración (4 listas, 36 candidatos, 2 sedes, 8 mesas y 32 votantes base).
- **S02 (Prerrequisito único):** Los equipos macOS y Windows donde se instale cuentan con Node.js 18+ y un navegador moderno (Chrome, Edge, Safari o Firefox).
- **S03 (Normalización de apellidos):** Los apellidos con tildes o letra `Ñ` se normalizan (NFD, `Ñ → N`) para asignarse de manera determinística a los rangos `A–Z`.
- **S04 (Corrección de referencia Excel):** Ante la inconsistencia detectada en `eLECCIONES.xlsx` (`O01`), toda verificación matemática se realiza contra controles independientes automatizados y no contra las fórmulas defectuosas de dicha hoja.

### 2.6 Distribución de Requerimientos (Alcance v1.0 vs. Evolución Futura)

- **Entrega v1.0 (implementada):** Todos los requerimientos clasificados como **Must** (`RF-01` a `RF-13`, `RNF-01` a `RNF-06`), **Should** (`RF-14`, `RNF-07`, `RNF-08`) y **Could** (`RF-15`).
- **Posibles ampliaciones futuras (`Won't` en v1.0):** Integración con directorio institucional SSO/LDAP, envío automatizado de comprobantes por correo electrónico, verificación criptográfica homomórfica y soporte multi-elección concurrente.

---

## 3. Requerimientos Específicos

### 3.1 Requerimientos de Interfaces Externas

#### 3.1.1 Interfaces de Usuario (UI)
- **IU-01 (Diseño responsivo y accesible):** La aplicación web debe adaptarse a escritorios (`>= 1280px`) y dispositivos móviles (`>= 375px`), cumpliendo contraste de lectura WCAG AA conforme a `DESIGN.md`.
- **IU-02 (Navegación clara por módulos):** Barra superior persistente con acceso a `Inicio`, `Candidaturas`, `Sedes y Mesas`, `Cabina` (solo votante autenticado), `Escrutinio` y `Tribunal` (solo admin/operador), más indicador visible de estado (`ABIERTO` / `CERRADO` / `CONFIGURACION`).
- **IU-03 (Cabina de votación guiada en 3 pasos):** Paso 1 selección de Presidente (o Blanco/Nulo); Paso 2 selección de exactamente 8 Directores con contador en vivo `X / 8` y desglose por lista (o Blanco/Nulo); Paso 3 pantalla de resumen y confirmación definitiva irreversible.
- **IU-04 (Comprobante imprimible):** Vista dedicada compatible con impresión directa (`@media print`, ocultando controles de navegación mediante `.no-print`) que muestra código de verificación, datos de participación y aviso explícito de secreto del voto.

#### 3.1.2 Interfaces de Hardware
- **IH-01:** No requiere hardware especializado (lectores biométricos ni urnas físicas). Opera sobre cualquier computador personal macOS (Apple Silicon o Intel) o Windows 10/11 (x64/ARM64) con al menos 4 GB de RAM y 250 MB de disco libre.

#### 3.1.3 Interfaces de Software
- **IS-01 (API REST JSON):** Exposición de endpoints bajo `/api/*` con carga y respuesta en `application/json; charset=utf-8` y códigos HTTP semánticos (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- **IS-02 (Motor SQLite embebido):** Persistencia en `data/electoral.sqlite` mediante `sql.js` (SQLite 3 WASM) con `PRAGMA foreign_keys = ON`.
- **IS-03 (Exportación interoperable):** Generación de archivos `.csv` con marca BOM UTF-8 (`\uFEFF`) y saltos CRLF (`\r\n`) para apertura directa sin pérdida de tildes en Microsoft Excel (Windows/macOS), y exportación estructurada `.json`.
- **IS-04 (Lanzadores nativos):** Scripts `iniciar-mac.command` (macOS) e `iniciar-windows.bat` (Windows) que instalan dependencias, compilan el frontend si falta `dist/`, levantan el servidor y abren el navegador.

#### 3.1.4 Interfaces de Comunicación
- **IC-01:** Protocolo HTTP/1.1 sobre `localhost:3000` (configurable vía `PORT` en `.env`).
- **IC-02:** Autenticación sin estado mediante cabecera `Authorization: Bearer <JWT>` firmada con `HS256` (expiración 8 horas), cabeceras de endurecimiento HTTP (`helmet`) y límite de cuerpo JSON de `1 MB`.

---

### 3.2 Requerimientos de Usuario y Requerimientos Funcionales del Sistema (RF)

Cada requerimiento sigue el refinamiento en dos niveles (Sommerville) y la fórmula sintáctica **`El sistema debe + verbo + objeto + condición`**:

#### 3.2.1 Módulo de Administración Electoral y Horarios

##### RF-01 — Configuración del proceso electoral y ventana horaria
- **Requerimiento de usuario:** El administrador necesita definir el nombre de la elección, las fechas y horas de apertura y cierre, y los cupos de directores.
- **Requerimiento de sistema:** *El sistema debe permitir al usuario con rol `ADMIN` actualizar el nombre, descripción, fecha/hora de inicio, fecha/hora de cierre, estado (`CONFIGURACION`, `ABIERTO`, `CERRADO`) y cupos de directores (`1..20`) del proceso activo, siempre que la fecha de cierre sea estrictamente posterior a la de inicio.*
- **Entradas:** `nombre`, `descripcion`, `fecha_inicio`, `fecha_fin`, `estado`, `cupos_directores`.
- **Salidas / Efecto:** Registro actualizado en `procesos_electorales` y evento registrado en `auditoria_eventos`.
- **Excepciones:** `400 Bad Request` si `fecha_fin <= fecha_inicio`, nombre vacío o estado inválido; `403 Forbidden` si el rol no es `ADMIN`.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un administrador autenticado, *cuando* envía una configuración con fecha de cierre anterior a la de inicio, *entonces* el sistema rechaza la operación con `400` y conserva el horario previo.

##### RF-02 — Cierre oficial del proceso y bloqueo de mesas
- **Requerimiento de usuario:** Al concluir la jornada, el administrador necesita cerrar la elección para impedir nuevos votos y habilitar la publicación oficial de resultados.
- **Requerimiento de sistema:** *El sistema debe cerrar automáticamente todas las mesas del proceso y bloquear nuevas votaciones cuando el administrador cambie el estado del proceso electoral a `CERRADO`.*
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un proceso abierto con 8 mesas activas, *cuando* el `ADMIN` cambia el estado a `CERRADO`, *entonces* las 8 mesas pasan a `CERRADA`, se bloquea la emisión de votos (`403`) y se habilitan los resultados públicos oficiales (`200`).

#### 3.2.2 Módulo de Gestión de Listas y Candidatos

##### RF-03 — Administración de listas electorales
- **Requerimiento de usuario:** El administrador requiere crear y actualizar las listas estudiantiles participantes con su número, nombre, siglas, eslogan, color y propuestas.
- **Requerimiento de sistema:** *El sistema debe permitir al `ADMIN` registrar y editar listas electorales asociadas al proceso activo, validando la obligatoriedad del nombre y la unicidad del número de lista dentro del proceso.*
- **Excepciones:** `409 Conflict` si el número de lista ya existe en el proceso activo.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un proceso con Listas 1 a 4, *cuando* el `ADMIN` intenta crear otra Lista 1, *entonces* el sistema rechaza el alta con `409`.

##### RF-04 — Administración de candidatos por dignidad y cuota de lista
- **Requerimiento de usuario:** El administrador debe registrar los candidatos de cada lista respetando el límite de 1 Presidente y 8 Directores por lista.
- **Requerimiento de sistema:** *El sistema debe permitir al `ADMIN` registrar y editar candidatos vinculados a una lista y dignidad (`PRESIDENTE` o `DIRECTOR`), impidiendo registrar más de 1 Presidente o más de 8 Directores en la misma lista.*
- **Excepciones:** `409 Conflict` si la lista ya posee Presidente o alcanzó los 8 Directores; `400 Bad Request` si faltan nombres o apellidos.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* una lista con 1 Presidente y 8 Directores, *cuando* se intenta agregar un 9.º Director o un 2.º Presidente, *entonces* el sistema devuelve `409` y mantiene íntegra la nómina.

#### 3.2.3 Módulo de Sedes y 8 Mesas Alfabéticas

##### RF-05 — Configuración y validación de rangos alfabéticos de mesas
- **Requerimiento de usuario:** El tribunal debe organizar las 4 mesas de Sede Quito y las 4 mesas de Sede El Valle por rangos de apellidos sin huecos ni traslapes.
- **Requerimiento de sistema:** *El sistema debe validar al guardar los rangos alfabéticos de las mesas de una sede que estos inicien en `A`, terminen en `Z`, sean estrictamente contiguos y no presenten solapamientos ni letras faltantes, reasignando automáticamente la mesa de los votantes de esa sede tras el guardado.*
- **Excepciones:** `400 Bad Request` indicando el par de mesas en conflicto o el intervalo de letras faltante.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un conjunto de rangos `A–D` y `D–Z`, *cuando* el `ADMIN` intenta guardarlos, *entonces* el sistema detecta solapamiento en `D` y rechaza el cambio con `400`.

##### RF-06 — Control operativo de mesas y consulta pública por apellido
- **Requerimiento de usuario:** Los estudiantes deben poder consultar qué mesa les corresponde según su sede y apellido, y los operadores deben poder abrir o cerrar cada mesa individualmente.
- **Requerimiento de sistema:** *El sistema debe determinar y retornar la mesa exacta de un apellido dado en la sede seleccionada normalizando tildes y `Ñ`, y permitir a roles `ADMIN` y `OPERADOR_MESA` cambiar el estado (`ABIERTA`/`CERRADA`) de cualquier mesa individual.*
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un usuario consultando `QUITO` con el apellido `Manangón`, *entonces* el sistema responde `Sede Quito — Mesa 3 (K–Q)` y su estado vigente.

#### 3.2.4 Módulo de Padrón Electoral y Acceso por Roles (RBAC)

##### RF-07 — Registro de padrón y asignación automática de mesa
- **Requerimiento de usuario:** El administrador debe empadronar estudiantes autorizados y habilitarlos o inhabilitarlos para votar.
- **Requerimiento de sistema:** *El sistema debe permitir al `ADMIN` registrar votantes con cédula única (`6–13` dígitos), nombres, apellidos, sede y clave cifrada con `bcrypt`, asignando automáticamente la mesa correspondiente según el primer apellido, y cambiar su estado de habilitación sin revelar preferencias de voto.*
- **Excepciones:** `409 Conflict` si la cédula ya consta en el padrón del proceso activo.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* el registro del estudiante con apellido `Alvarado` en `Sede Quito`, *cuando* el `ADMIN` confirma el alta, *entonces* queda asignado automáticamente a `Mesa 1 (A–C)` con `ha_votado = 0`.

##### RF-08 — Autenticación diferenciada y autorización basada en roles (RBAC)
- **Requerimiento de usuario:** El sistema debe distinguir entre votantes, operadores de mesa y administradores para proteger la configuración y los resultados.
- **Requerimiento de sistema:** *El sistema debe autenticar a votantes (cédula y clave) y a personal del tribunal (usuario y contraseña) emitiendo un token JWT firmado, y verificar el rol autorizado en cada endpoint protegido del servidor.*
- **Excepciones:** `401 Unauthorized` ante credenciales inválidas o token expirado; `403 Forbidden` ante rol insuficiente o votante inhabilitado.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un usuario autenticado con rol `VOTANTE`, *cuando* envía una petición `PUT /api/admin/proceso`, *entonces* el servidor responde `403 Forbidden`.

#### 3.2.5 Módulo de Presentación de Candidatos

##### RF-09 — Presentación de oferta electoral condicionada al horario abierto
- **Requerimiento de usuario:** Los votantes necesitan conocer listas, fotos, propuestas y opciones de blanco/nulo antes de votar, únicamente mientras la elección está abierta.
- **Requerimiento de sistema:** *El sistema debe mostrar al público y votantes las listas, candidatos (Presidente y Directores), fotografías, propuestas y opciones de Voto en Blanco y Voto Nulo exclusivamente cuando el proceso esté en estado `ABIERTO` y dentro del intervalo `[fecha_inicio, fecha_fin]`.*
- **Excepciones:** `403 Forbidden` para público y votantes si el proceso está en `CONFIGURACION`, `CERRADO` o fuera de horario (los roles `ADMIN` y `OPERADOR_MESA` conservan acceso de supervisión).
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un proceso en estado `CERRADO`, *cuando* un usuario no administrativo consulta `GET /api/presentacion/candidatos`, *entonces* el sistema deniega la visualización con `403`.

#### 3.2.6 Módulo de Votación Secreta con Voto Cruzado y Comprobante

##### RF-10 — Selección con voto cruzado, blancos, nulos y validación en servidor
- **Requerimiento de usuario:** El votante debe poder elegir 1 Presidente de cualquier lista y 8 Directores de una o varias listas (o Blanco/Nulo por dignidad) con confirmación previa.
- **Requerimiento de sistema:** *El sistema debe validar en el servidor que cada papeleta contenga exactamente 1 candidato a Presidente (o `BLANCO`/`NULO`) y exactamente 8 candidatos distintos a Director pertenecientes al proceso activo (o `BLANCO`/`NULO`), rechazando cualquier papeleta con más de un Presidente, directores repetidos o cantidad distinta de 8 sin persistir datos parciales.*
- **Excepciones:** `400 Bad Request` con detalle del error de validación y rollback completo.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un votante habilitado enviando 2 presidentes, 5 directores, 9 directores o un director repetido, *cuando* se procesa `POST /api/votacion/emitir`, *entonces* el servidor retorna `400`, mantiene `0` votos registrados y conserva `ha_votado = 0`.

##### RF-11 — Registro atómico de voto secreto y control de voto único
- **Requerimiento de usuario:** El sistema debe asegurar que cada estudiante vote una sola vez y que nadie pueda conocer por quién votó.
- **Requerimiento de sistema:** *El sistema debe ejecutar en una única transacción ACID la verificación de horario/mesa/participación, la inserción del voto en `votos_anonimos` y `voto_directores_anonimos` (sin referencia al votante, cédula, comprobante ni marca temporal exacta), la creación del registro único en `participacion_comprobantes` y la actualización de `padron_votantes.ha_votado = 1`.*
- **Excepciones:** `409 Conflict` si el votante ya votó (incluyendo solicitudes concurrentes simultáneas); `403 Forbidden` si la mesa o el proceso están cerrados.
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un votante enviando 3 peticiones simultáneas (`Promise.all`) a `POST /api/votacion/emitir`, *cuando* el servidor las procesa, *entonces* exactamente 1 responde `201 Created`, las otras 2 responden `409 Conflict` y se registra exactamente `1` papeleta en urna.

##### RF-12 — Emisión y consulta de Comprobante de Participación desvinculado
- **Requerimiento de usuario:** El votante debe recibir una constancia imprimible de que votó sin exponer su elección.
- **Requerimiento de sistema:** *El sistema debe generar y retornar tras la emisión exitosa un comprobante único (`UCE-XXXX-XXXX-XXXX`) con fecha, sede, mesa, datos del votante y aviso explícito de secreto electoral, omitiendo completamente cualquier identificador de voto o candidato seleccionado.*
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un voto emitido con éxito, *cuando* el votante consulta `GET /api/votacion/comprobante`, *entonces* recibe su código `UCE-*` y ningún campo de la respuesta contiene candidatos elegidos ni `voto_id`.

#### 3.2.7 Módulo de Escrutinio, Consolidación y Exportación

##### RF-13 — Conteo por mesa, por sede, consolidado de 8 mesas y detección de empates
- **Requerimiento de usuario:** Se deben sumar las 4 mesas de Quito y las 4 mesas de El Valle para obtener totales por candidato, blancos, nulos, ganador presidencial y los 8 escaños de directores.
- **Requerimiento de sistema:** *El sistema debe calcular resultados filtrables por mesa (8 mesas), sede (`QUITO`, `EL_VALLE`) y consolidado general, contabilizando por separado votos válidos, blancos y nulos por dignidad, proclamando al Presidente por mayoría simple y a los 8 Directores de mayor votación individual acumulada, y marcando explícitamente estados de empate (`EMPATE_REQUIERE_DEFINICION` y `EMPATE_EN_CORTE_ESCANOS`).*
- **Prioridad MoSCoW:** `Must`.
- **Criterio de aceptación:** *Dado* un escrutinio con votos en las 8 mesas, *cuando* se consulta `GET /api/resultados`, *entonces* para cada uno de los 36 candidatos se cumple `Total = Quito + El Valle = Suma(8 mesas)` y se detectan empates exactos cuando correspondan.

##### RF-14 — Visibilidad condicionada al cierre y exportación de reportes
- **Requerimiento de usuario:** Los resultados públicos solo deben verse al cerrar la elección, diferenciándose de los preliminares del tribunal, y deben poder descargarse para análisis en Excel.
- **Requerimiento de sistema:** *El sistema debe restringir la consulta y exportación de resultados (`CSV` con BOM UTF-8 y `JSON`) a roles administrativos mientras el proceso esté abierto (etiquetándolos `RESULTADOS PRELIMINARES`) y habilitarlos al público únicamente cuando el estado sea `CERRADO` (etiquetándolos `RESULTADOS OFICIALES — PROCESO CERRADO`).*
- **Prioridad MoSCoW:** `Should`.
- **Criterio de aceptación:** *Dado* un proceso `ABIERTO`, *cuando* un cliente sin sesión solicita `GET /api/resultados`, *entonces* recibe `403`; al cambiar a `CERRADO`, recibe `200` con etiqueta oficial y descarga CSV válido.

#### 3.2.8 Módulo de Simulación de 8 Mesas y Auditoría

##### RF-15 — Simulación determinística de 8 mesas y bitácora administrativa
- **Requerimiento de usuario:** El equipo y el docente requieren demostrar el comportamiento completo de las 8 mesas y auditar eventos administrativos.
- **Requerimiento de sistema:** *El sistema debe permitir al `ADMIN` ejecutar una simulación determinística de 160 papeletas (20 por cada una de las 8 mesas) con voto cruzado, blancos y nulos verificando cuadratura exacta contra un control independiente en memoria, y consultar los últimos 50 eventos de `auditoria_eventos`.*
- **Prioridad MoSCoW:** `Could`.
- **Criterio de aceptación:** *Dado* un administrador ejecutando `POST /api/admin/simulacion` o `npm run simulate`, *entonces* se generan 160 papeletas en 8 mesas con `cuadra_exacto = true` y 0 discrepancias candidato por candidato.

---

### 3.3 Requerimientos No Funcionales (RNF)

Clasificados según la taxonomía de Sommerville y Gómez:

#### 3.3.1 Requerimientos del Producto

| ID | Atributo | Especificación Medible | Método de Verificación |
| :--- | :--- | :--- | :--- |
| **RNF-01** | **Seguridad de credenciales y sesiones** | Todas las contraseñas deben cifrarse con `bcryptjs` (factor de costo `10`). Toda sesión debe autenticarse mediante JWT firmado (`HS256`) con expiración máxima de `8 horas`. | Inspección de `seedData.js`, `authRoutes.js` y pruebas `CP-06`. |
| **RNF-02** | **Integridad transaccional y concurrencia** | El `100 %` de las emisiones de voto deben ejecutarse en una transacción SQLite ACID con guardado atómico a disco (`.tmp` + `renameSync`), garantizando `0` votos duplicados y `0` votos parciales ante peticiones concurrentes. | Prueba automatizada `CP-04` (`Promise.all`) y `CP-05`. |
| **RNF-03** | **Rendimiento y eficiencia** | El tiempo de respuesta del servidor para autenticación, emisión de voto y cálculo del escrutinio consolidado de 8 mesas debe ser inferior a **`300 ms`** en hardware local estándar (`<= 500` papeletas). | Ejecución cronometrada de `npm test` (tiempos medidos `< 400 ms` incluyendo bcrypt en prueba de integración). |
| **RNF-04** | **Usabilidad y accesibilidad** | La cabina debe guiar al votante en máximo 3 pasos claros con feedback inmediato de cuota (`X / 8`) y mensajes de error comprensibles en español, manteniendo contraste de lectura compatible con WCAG AA. | Auditoría visual en navegador (`1280×800`) y prueba de usabilidad (`T26`). |

#### 3.3.2 Requerimientos de la Organización

| ID | Atributo | Especificación Medible | Método de Verificación |
| :--- | :--- | :--- | :--- |
| **RNF-05** | **Portabilidad multiplataforma** | El sistema debe instalarse, compilarse y ejecutarse sin errores en **macOS** y **Windows 10/11** usando únicamente Node.js `>= 18.0.0`, sin compiladores nativos C/C++. | Workflow CI en `.github/workflows/ci.yml` sobre matriz `macos-latest` y `windows-latest`, más lanzadores `iniciar-mac.command` e `iniciar-windows.bat`. |
| **RNF-06** | **Estándares de arquitectura y mantenibilidad** | El código debe organizarse en capas separadas (`client/`, `server/routes/`, `server/services/`, `server/db/`, `tests/`) con reglas de diseño documentadas en `DESIGN.md` y documentación académica completa (`T01–T31`). | Revisión estructural del repositorio GitHub. |

#### 3.3.3 Requerimientos Externos

| ID | Atributo | Especificación Medible | Método de Verificación |
| :--- | :--- | :--- | :--- |
| **RNF-07** | **Privacidad por defecto y secreto del voto** | Las tablas `votos_anonimos` y `voto_directores_anonimos` deben carecer físicamente de las columnas `votante_id`, `cedula`, `codigo_comprobante` y marcas temporales de alta precisión. La bitácora `auditoria_eventos` jamás debe registrar elecciones de votantes. | Prueba automatizada `PRAGMA table_info(votos_anonimos)` en `CP-03` y revisión de esquema `schema.sql`. |
| **RNF-08** | **Interoperabilidad de reportes** | La exportación CSV debe incluir BOM UTF-8 (`\uFEFF`) y separadores estándar para abrirse sin caracteres corruptos en Microsoft Excel (Windows/macOS) y LibreOffice Calc. | Prueba en vivo de `GET /api/resultados/exportar?formato=csv`. |

---

### 3.4 Requerimientos para Sistemas Críticos (*Safety* y *Security*)

Atendiendo el principio de sistemas críticos (*«El ingeniero debe prever no solo lo que el sistema debe hacer, sino lo que jamás debe permitir»*, Sommerville):

| ID | Categoría | Lo que el sistema JAMÁS debe permitir | Mecanismo de Protección Implementado |
| :--- | :--- | :--- | :--- |
| **SC-01** | *Security* / Integridad | **Jamás** permitir que un mismo votante emita más de un voto en un proceso electoral. | Verificación transaccional `ha_votado === 0` + restricción SQL `UNIQUE(proceso_id, votante_id)` en `participacion_comprobantes`. |
| **SC-02** | *Security* / Privacidad | **Jamás** vincular la identidad del votante o su comprobante con los candidatos elegidos. | Separación física de tablas (`padron_votantes`/`participacion_comprobantes` sin FK ni relación con `votos_anonimos`), ausencia de timestamp correlacionable en votos y omisión de preferencias en comprobante y auditoría. |
| **SC-03** | *Safety* / Validez | **Jamás** aceptar votos fuera del horario configurado, con el proceso en configuración/cerrado o con la mesa cerrada. | Evaluación obligatoria de `evaluateProcessSchedule()` y `mesa.estado === 'ABIERTA'` dentro de la transacción de servidor. |
| **SC-04** | *Safety* / Consistencia | **Jamás** persistir conteos parciales, 2 presidentes o directores duplicados en una misma papeleta. | Validación completa en `validateBallotPayload()`, restricción SQL `UNIQUE(voto_id, candidato_id)` y `ROLLBACK` automático ante cualquier error. |
| **SC-05** | *Security* / Autorización | **Jamás** permitir que usuarios no autenticados o con rol `VOTANTE` modifiquen configuración, listas, mesas, padrón o cierren el proceso. | Middleware `requireAuth(['ADMIN'])` y `requireAuth(['ADMIN', 'OPERADOR_MESA'])` en todas las rutas `/api/admin/*`. |
| **SC-06** | *Security* / Confidencialidad | **Jamás** exponer resultados parciales al público o votantes antes del cierre oficial del proceso. | Validación de visibilidad `checkVisibility()` en `/api/resultados` y `/api/resultados/exportar`. |

---

### 3.5 Requerimientos de Datos Lógicos e Integridad Referencial

El modelo relacional normalizado (`server/db/schema.sql`) exige las siguientes entidades y restricciones obligatorias:
1. `usuarios_admin`: credenciales cifradas del tribunal (`username UNIQUE`, `rol IN ('ADMIN','OPERADOR_MESA')`).
2. `procesos_electorales`: definición y estado de la jornada (`estado IN ('CONFIGURACION','ABIERTO','CERRADO')`, `cupos_directores >= 1`).
3. `sedes` y `mesas`: `UNIQUE(proceso_id, codigo)` y `UNIQUE(sede_id, numero)`, garantizando exactamente 2 sedes (`QUITO`, `EL_VALLE`) y 4 mesas por sede.
4. `listas` y `candidatos`: `UNIQUE(proceso_id, numero)` y `dignidad IN ('PRESIDENTE','DIRECTOR')`.
5. `padron_votantes` y `participacion_comprobantes`: `UNIQUE(proceso_id, cedula)`, `UNIQUE(proceso_id, votante_id)` y `codigo_comprobante UNIQUE`.
6. `votos_anonimos` y `voto_directores_anonimos`: **ruptura deliberada de relación con identidad**, `tipo_presidente`/`tipo_directores IN ('VALIDO','BLANCO','NULO')` y `UNIQUE(voto_id, candidato_id)`.
7. `auditoria_eventos`: registro cronológico de acciones administrativas exclusivamente.

*(El DER completo, el Diccionario de Datos en notación formal y las tablas de decisión P-Specs constan en `docs/03-modelamiento-dfd-der-pspecs.md`.)*

---

### 3.6 Modelado de Casos de Uso, Validación y Gestión de Cambios

#### 3.6.1 Diagrama de Casos de Uso

```mermaid
flowchart LR
    P((Público))
    V((Votante))
    O((Operador de Mesa))
    A((Administrador))

    subgraph Limite["Límite del Sistema: UCE:voto"]
        CU01["CU-01: Consultar Candidatos y Propuestas"]
        CU02["CU-02: Consultar Sede y Mesa por Apellido"]
        CU03["CU-03: Autenticarse por Rol"]
        CU04["CU-04: Emitir Voto Secreto (Voto Cruzado)"]
        CU05["CU-05: Consultar / Imprimir Comprobante"]
        CU06["CU-06: Consultar y Exportar Resultados"]
        CU07["CU-07: Configurar Proceso, Listas, Mesas y Padrón"]
        CU08["CU-08: Abrir / Cerrar Mesas y Proceso"]
        CU09["CU-09: Simular 8 Mesas y Revisar Auditoría"]
    end

    P --> CU01
    P --> CU02
    P --> CU06
    V --> CU01
    V --> CU03
    V --> CU04
    V --> CU05
    V --> CU06
    O --> CU03
    O --> CU06
    O --> CU08
    A --> CU03
    A --> CU06
    A --> CU07
    A --> CU08
    A --> CU09
```

#### 3.6.2 Validación de Calidad del SRS (Cinco Comprobaciones)

| Propiedad | Verificación Aplicada en `UCE:voto` |
| :--- | :--- |
| **Validez** | Cada RF responde directamente al enunciado del proyecto, a `Transcripción_del_Audio.md` (1 Presidente + 8 Directores, voto cruzado, 2 sedes × 4 mesas) y a `eLECCIONES.xlsx`. |
| **Consistencia** | Se resolvieron contradicciones iniciales (ej. descartando «listas cerradas» a favor de **voto cruzado** `R01` y unificando **Sede El Valle** `D05`). No existen requerimientos contradictorios. |
| **Completitud** | Se especifican flujos principales, alternativos, excepciones HTTP, reglas de blancos/nulos/empates, seguridad crítica y exportación. |
| **Realismo** | Validado con la implementación real en Node.js + React + SQLite WASM ejecutable en macOS y Windows sin dependencias costosas. |
| **Verificabilidad** | Cada RF y RNF cuenta con criterios *Dado/Cuando/Entonces* y pruebas automatizadas verificadas en `tests/electoral.test.js` (`8/8` aprobadas). |

#### 3.6.3 Procedimiento Formal de Gestión de Cambios

Cualquier modificación a la línea base `v1.0` de este SRS debe seguir el flujo formal de 5 etapas:
1. **Solicitud:** Registro del cambio propuesto, solicitante y justificación (ej. nueva regla electoral solicitada por el docente).
2. **Análisis de impacto:** Evaluación de efecto en costo, cronograma, módulos de código, esquema SQL y casos de prueba usando la Matriz de Trazabilidad (Apéndice B).
3. **Decisión:** Aprobación o rechazo por el equipo y el docente evaluador.
4. **Implementación:** Modificación del SRS (incremento de versión), actualización del código y control de versiones en GitHub.
5. **Verificación:** Ejecución de regresión (`npm test`, `npm run simulate` y CI en macOS/Windows) y notificación del cierre.

---

## 4. Apéndices

### Apéndice A — Priorización MoSCoW e Historias de Usuario

#### Clasificación MoSCoW
- **Must (Debe estar):** `RF-01` a `RF-13`, `RNF-01` a `RNF-06`, `SC-01` a `SC-06` (núcleo electoral completo).
- **Should (Debería estar):** `RF-14`, `RNF-07`, `RNF-08` (control de visibilidad preliminar/oficial y exportación CSV/JSON).
- **Could (Podría estar):** `RF-15` (simulación determinística de 8 mesas en un clic y bitácora de auditoría).
- **Won't (No por ahora en v1.0):** Biometría, blockchain, notificaciones SMS/correo externas y SSO institucional.

#### Historias de Usuario Representativas
- **HU-01 (Presentación):** *Como votante, quiero revisar las listas, candidatos y propuestas antes de votar, para tomar una decisión informada.*
  - **Dado** que el proceso está `ABIERTO` dentro del horario, **Cuando** ingreso a `Candidaturas`, **Entonces** visualizo las 4 listas, 1 Presidente y 8 Directores por lista, sus propuestas y las opciones de Blanco/Nulo.
- **HU-02 (Voto Cruzado Secreto):** *Como votante habilitado, quiero elegir 1 Presidente y 8 Directores combinando diferentes listas y recibir un comprobante sin exponer mi elección, para ejercer un voto secreto y válido.*
  - **Dado** un votante autenticado con `ha_votado = 0`, **Cuando** selecciona 1 Presidente y 8 Directores distintos y confirma, **Entonces** el sistema guarda el voto anónimamente, marca su participación y emite un código `UCE-*` bloqueando cualquier segundo voto.
- **HU-03 (Consolidado 8 Mesas):** *Como administrador electoral, quiero consolidar automáticamente las 4 mesas de Quito y las 4 mesas de El Valle y exportar el acta a CSV, para proclamar ganadores sin errores manuales de suma.*
  - **Dado** el cierre de la jornada con votos en las 8 mesas, **Cuando** consulto `Escrutinio` y pulso `CSV (Excel)`, **Entonces** obtengo totales exactos por candidato, sede y mesa con `cuadra_exacto = true`.

---

### Apéndice B — Matriz de Trazabilidad de Requerimientos

| ID | Requerimiento | Origen | Caso de Uso | Módulo / Archivo | Pruebas | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **RF-01** | Configurar proceso electoral y horario | Enunciado / `T02` | CU-07 | `server/routes/adminRoutes.js`, `AdminPage.jsx` | `CP-06` | Verificado |
| **RF-02** | Cierre oficial de proceso y mesas | Enunciado / `T16` | CU-08 | `server/routes/adminRoutes.js`, `AdminPage.jsx` | `CP-06` | Verificado |
| **RF-03** | Gestionar listas electorales | `eLECCIONES.xlsx` / `T13` | CU-07 | `server/routes/adminRoutes.js`, `AdminPage.jsx` | API + Seed | Verificado |
| **RF-04** | Gestionar candidatos (1 Pres. + 8 Dir.) | Transcripción / `R01–R02` | CU-07 | `server/routes/adminRoutes.js`, `seedData.js` | API + Seed | Verificado |
| **RF-05** | Validar rangos alfabéticos de 8 mesas | Transcripción / `R03` | CU-07 | `server/services/alphabetService.js`, `adminRoutes.js` | `CP-01` | Verificado |
| **RF-06** | Consultar mesa por apellido y controlar mesas | Transcripción / `T14` | CU-02, CU-08 | `publicRoutes.js`, `SedesMesasPage.jsx` | `CP-01` | Verificado |
| **RF-07** | Gestionar padrón y asignación automática | Enunciado / `D06` | CU-07 | `adminRoutes.js`, `seedData.js` | `CP-01`, `CP-03` | Verificado |
| **RF-08** | Autenticación JWT y control de roles RBAC | Enunciado / `T12` | CU-03 | `authRoutes.js`, `middleware/auth.js` | `CP-06` | Verificado |
| **RF-09** | Presentar candidatos solo en horario abierto | Enunciado / `T15` | CU-01 | `publicRoutes.js`, `CandidatosPage.jsx` | `CP-03`, `CP-06` | Verificado |
| **RF-10** | Validar papeleta cruzada, blancos y nulos | Transcripción / `D02–D03` | CU-04 | `ballotRulesService.js`, `VotacionPage.jsx` | `CP-03`, `CP-05` | Verificado |
| **RF-11** | Voto secreto ACID y control 1 votante = 1 voto | Enunciado / `D06` | CU-04 | `votingService.js`, `schema.sql` | `CP-03`, `CP-04` | Verificado |
| **RF-12** | Emitir y consultar comprobante sin vínculo | Enunciado / `T18` | CU-05 | `votingService.js`, `votingRoutes.js` | `CP-03` | Verificado |
| **RF-13** | Escrutinio 8 mesas, ganadores y empates | Transcripción / `D04`, `O01` | CU-06 | `resultsService.js`, `ballotRulesService.js` | `CP-02`, `CP-07` | Verificado |
| **RF-14** | Visibilidad al cierre y exportación CSV/JSON | Cronograma / `T21` | CU-06 | `resultsRoutes.js`, `ResultadosPage.jsx` | `CP-06`, Smoke | Verificado |
| **RF-15** | Simulación 8 mesas y bitácora administrativa | Cronograma / `T23` | CU-09 | `votingService.js`, `scripts/simulate-8-mesas.js` | `CP-07` | Verificado |
| **RNF-01** | Contraseñas `bcrypt` + JWT `HS256` | Estándar seguridad | Transversal | `authRoutes.js`, `middleware/auth.js` | `CP-06` | Verificado |
| **RNF-02** | Atomicidad SQLite ACID y concurrencia | Sistemas críticos / `T25` | CU-04 | `database.js`, `votingService.js` | `CP-04`, `CP-05` | Verificado |
| **RNF-03** | Tiempo de respuesta `< 300 ms` | Calidad de producto | Transversal | `server/` | `npm test` | Verificado |
| **RNF-04** | Usabilidad 3 pasos y contraste WCAG AA | Diseño UI / `T26` | Transversal | `client/`, `DESIGN.md` | Auditoría UI | Verificado |
| **RNF-05** | Portabilidad macOS y Windows sin C++ | Requerimiento usuario | Transversal | `sql.js`, `iniciar-*.{command,bat}`, `ci.yml` | CI macOS/Win | Verificado |
| **RNF-07** | Privacidad por defecto (urna sin identidad) | Semana 11 / `D06` | CU-04 | `server/db/schema.sql` | `CP-03` | Verificado |

---

### Apéndice C — Catálogo de Decisiones y Reglas Electorales Resueltas

| Código | Tema | Decisión Cerrada en Línea Base `v1.0` |
| :--- | :--- | :--- |
| **R01** | Dignidades y voto cruzado | `1 Presidente + 8 Directores` con libertad para combinar candidatos de distintas listas. |
| **R02** | Listas configurables | 4 listas precargadas (`CARLOS/D1–D8`, `MARIA/A1–A8`, `LUIS/B1–B8`, `DIEGO/E1–E8`); ampliables desde administración. |
| **R03** | Sedes y 8 mesas | **Sede Quito** y **Sede El Valle**, 4 mesas por sede (`A–C`, `D–J`, `K–Q`, `R–Z`), validando cobertura `A–Z` sin huecos ni solapamientos. |
| **D01** | Modalidad | Votación directa en pantalla con control de padrón + escrutinio consolidado por mesa/sede + simulador de 8 mesas. |
| **D02** | Selección de Directores | Exige exactamente 8 directores distintos para voto válido (conforme a la transcripción), o Voto en Blanco / Voto Nulo. |
| **D03** | Blancos y Nulos | Independientes por dignidad (`PRESIDENTE` separado de `DIRECTORES`). |
| **D04** | Ganadores y empates | Mayoría simple para Presidente y top 8 individual consolidado para Directores; detección explícita de empates en 1.º lugar o corte del 8.º escaño. |
| **D05** | Nombre oficial segunda sede | Unificado como **Sede El Valle** (`EL_VALLE`), conservando la referencia geográfica *El Valle / Amaguaña* en dirección. |
| **D06** | Padrón y voto secreto | Cédula + clave (`bcrypt`), participación única en transacción ACID y separación física de tablas entre identidad y urna. |
| **O01** | Error de fórmulas en Excel | Documentado y superado mediante cálculo directo en SQL y verificación independiente automatizada (`0` discrepancias). |
