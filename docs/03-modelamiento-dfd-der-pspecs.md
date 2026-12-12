# Fase 3 — Modelamiento Estructurado: Casos de Uso, DFD Balanceado, DER, Diccionario de Datos y P-Specs (T06–T09 · Hito H03)

---

## 1. Diagrama y Especificación de Casos de Uso (T06)

```mermaid
flowchart LR
    V((Votante))
    A((Administrador))
    O((Operador de Mesa))
    P((Público))

    subgraph Sistema["Sistema Web Electoral UCE"]
        CU1["CU-01: Consultar Candidatos y Propuestas"]
        CU2["CU-02: Consultar Sede y Mesa por Apellido"]
        CU3["CU-03: Autenticarse en el Sistema"]
        CU4["CU-04: Emitir Voto Secreto (Voto Cruzado)"]
        CU5["CU-05: Obtener Comprobante de Participación"]
        CU6["CU-06: Consultar y Exportar Resultados"]
        CU7["CU-07: Configurar Proceso, Listas, Sedes y Padrón"]
        CU8["CU-08: Abrir/Cerrar Mesas y Proceso"]
        CU9["CU-09: Ejecutar Simulación de 8 Mesas"]
    end

    P --> CU1
    P --> CU2
    P --> CU6
    V --> CU1
    V --> CU3
    V --> CU4
    V --> CU5
    V --> CU6
    O --> CU3
    O --> CU8
    O --> CU6
    A --> CU3
    A --> CU6
    A --> CU7
    A --> CU8
    A --> CU9
```

**Narrativa del Caso de Uso Crítico (`CU-04: Emitir Voto Secreto`):**
- **Actor principal:** Votante habilitado.
- **Precondiciones:** Sesión activa (`JWT` válido), proceso en estado `ABIERTO` dentro de horario, mesa asignada `ABIERTA` y `ha_votado = 0`.
- **Flujo principal:** (1) Selecciona 1 Presidente o Blanco/Nulo; (2) Selecciona exactamente 8 Directores distintos de una o varias listas, o Blanco/Nulo; (3) Revisa resumen y confirma; (4) El servidor ejecuta transacción ACID: inserta voto en `votos_anonimos` + `voto_directores_anonimos`, registra `participacion_comprobantes` y actualiza `padron_votantes.ha_votado = 1`; (5) Retorna el comprobante sin revelar preferencias.
- **Flujos alternativos:** (A1) Si ya votó → error `409`; (A2) Si horario venció o mesa cerrada → error `403`; (A3) Si selecciona <8, >8 o directores repetidos → error `400` con rollback total.

---

## 2. Diagramas de Flujo de Datos — DFD Balanceado (T06)

### 2.1 DFD Nivel 0 (Diagrama de Contexto)

```mermaid
flowchart LR
    V["Votante"]
    A["Administrador / Operador"]
    S(("0. Sistema Electoral Universitario"))

    V -->|"Credenciales + Papeleta electoral"| S
    S -->|"Oferta de candidatos + Comprobante + Resultados oficiales"| V
    A -->|"Configuración, listas, mesas, padrón y cierre"| S
    S -->|"Reportes por mesa/sede/consolidado + Exportaciones + Auditoría"| A
```

**Narrativa:** El sistema recibe únicamente entradas de dos entidades externas (`Votante` y `Administrador / Operador`) y retorna consultas de oferta electoral, comprobantes de participación y reportes de escrutinio. No existen flujos espontáneos ni agujeros negros.

### 2.2 DFD Nivel 1 (Descomposición por Procesos — Balanceado con Nivel 0)

```mermaid
flowchart TD
    V["Votante"]
    A["Administrador / Operador"]

    P1(("1. Gestión Electoral y Padrón"))
    P2(("2. Autenticación y Control de Acceso"))
    P3(("3. Presentación de Candidatos"))
    P4(("4. Validación y Registro de Voto Secreto"))
    P5(("5. Escrutinio y Consolidación 8 Mesas"))

    D1[("D1: Configuración, Listas, Sedes y Mesas")]
    D2[("D2: Padrón y Participación")]
    D3[("D3: Urna Anónima de Votos")]

    A -->|"Configuración, listas, mesas, padrón y cierre"| P1
    P1 -->|"Actualiza estructura"| D1
    P1 -->|"Registra votantes"| D2

    V -->|"Credenciales"| P2
    A -->|"Credenciales"| P2
    D2 -->|"Datos de verificación"| P2
    P2 -->|"Sesión autorizada"| P3
    P2 -->|"Sesión autorizada"| P4

    D1 -->|"Listas, candidatos y estado abierto"| P3
    P3 -->|"Oferta de candidatos"| V

    V -->|"Papeleta electoral"| P4
    D1 -->|"Reglas, horario y estado de mesa"| P4
    D2 -->|"Estado ha_votado"| P4
    P4 -->|"Voto sin identidad"| D3
    P4 -->|"Marca ya votó + código comprobante"| D2
    P4 -->|"Comprobante de participación"| V

    D1 -->|"Catálogo candidatos, sedes y mesas"| P5
    D3 -->|"Votos anónimos por mesa"| P5
    D2 -->|"Conteo de participación"| P5
    P5 -->|"Resultados oficiales"| V
    P5 -->|"Reportes por mesa/sede/consolidado + Exportaciones"| A
```

### 2.3 DFD Nivel 2 (Detalle del Proceso 4: Validación y Registro de Voto Secreto)

```mermaid
flowchart TD
    V["Votante"]
    P41(("4.1 Verificar Horario, Mesa y Padrón"))
    P42(("4.2 Validar Papeleta según P-Specs"))
    P43(("4.3 Persistir Urna Anónima y Marcar Participación ACID"))
    P44(("4.4 Emitir Comprobante Desvinculado"))

    D1[("D1: Config/Mesas/Candidatos")]
    D2[("D2: Padrón y Participación")]
    D3[("D3: Urna Anónima")]

    V -->|"Papeleta electoral"| P41
    D1 -->|"Horario y estado mesa"| P41
    D2 -->|"Estado habilitado y ha_votado"| P41
    P41 -->|"Votante autorizado"| P42
    D1 -->|"Candidatos y cupos"| P42
    P42 -->|"Papeleta normalizada"| P43
    P43 -->|"Inserta voto sin votante_id"| D3
    P43 -->|"Marca ha_votado=1 y código"| D2
    P43 -->|"Confirmación ACID"| P44
    P44 -->|"Comprobante de participación"| V
```

---

## 3. Diagrama Entidad-Relación — DER Normalizado (T07)

Obsérvese la **ruptura deliberada de relación** entre `PADRON_VOTANTES / PARTICIPACION_COMPROBANTES` y `VOTOS_ANONIMOS` para garantizar el secreto del voto por diseño.

```mermaid
erDiagram
    PROCESOS_ELECTORALES ||--o{ SEDES : contiene
    SEDES ||--o{ MESAS : agrupa
    PROCESOS_ELECTORALES ||--o{ LISTAS : registra
    LISTAS ||--o{ CANDIDATOS : integra
    PROCESOS_ELECTORALES ||--o{ PADRON_VOTANTES : habilita
    SEDES ||--o{ PADRON_VOTANTES : asigna_sede
    MESAS ||--o{ PADRON_VOTANTES : asigna_mesa
    PADRON_VOTANTES ||--o| PARTICIPACION_COMPROBANTES : genera_unico
    MESAS ||--o{ PARTICIPACION_COMPROBANTES : registra_en
    PROCESOS_ELECTORALES ||--o{ VOTOS_ANONIMOS : recibe_en_urna
    MESAS ||--o{ VOTOS_ANONIMOS : corresponde_a
    CANDIDATOS ||--o{ VOTOS_ANONIMOS : voto_presidente
    VOTOS_ANONIMOS ||--o{ VOTO_DIRECTORES_ANONIMOS : contiene_marcas
    CANDIDATOS ||--o{ VOTO_DIRECTORES_ANONIMOS : voto_director
```

---

## 4. Diccionario de Datos — Notación Formal (T07)

Convenciones académicas (`=`: está compuesto por, `+`: y, `{}`: repetición, `[]`: selección exclusiva, `()`: opcional):

```text
ProcesoElectoral = id + nombre + descripcion + fecha_inicio + fecha_fin
                 + [CONFIGURACION | ABIERTO | CERRADO] + cupos_directores

Sede             = id + proceso_id + [QUITO | EL_VALLE] + nombre + ciudad + direccion
Mesa             = id + sede_id + numero + nombre + letra_inicio + letra_fin + [ABIERTA | CERRADA]

Lista            = id + proceso_id + numero + nombre + siglas + eslogan + color_hex + {propuesta}
Candidato        = id + lista_id + [PRESIDENTE | DIRECTOR] + codigo_referencia
                 + orden + nombres + apellidos + cargo_etiqueta + biografia + propuesta_clave + foto_url

VotantePadron    = id + proceso_id + cedula + nombres + apellidos + (correo)
                 + sede_id + mesa_id + password_hash + [0 | 1] + [0 | 1]

Comprobante      = id + proceso_id + votante_id + mesa_id + codigo_comprobante + emitido_fecha

VotoAnonimo      = id + proceso_id + mesa_id
                 + [VALIDO | BLANCO | NULO] + (candidato_presidente_id)
                 + [VALIDO | BLANCO | NULO] + [VOTO_DIRECTO | SIMULACION]

MarcaDirector    = id + voto_id + candidato_id
```

---

## 5. Especificaciones de Proceso — P-Specs (T07)

### 5.1 Tabla de Decisión: Validación de Papeleta Electoral

| Condición / Regla | R1 | R2 | R3 | R4 | R5 | R6 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Proceso `ABIERTO` dentro de horario y mesa `ABIERTA` | S | S | S | S | N | S |
| Votante habilitado y `ha_votado = 0` | S | S | S | N | — | S |
| Presidente válido (`1` cand.) o `BLANCO` o `NULO` | S | N | S | — | — | S |
| Directores válidos (`8` distintos) o `BLANCO` o `NULO` | S | — | N | — | — | S |
| Envío concurrente duplicado | N | — | — | — | — | S |
| **Acción** | **Transacción ACID + Comprobante (`201`)** | **Rechazar (`400`)** | **Rechazar (`400`)** | **Bloquear doble voto (`409`)** | **Bloquear fuera de horario (`403`)** | **1.º gana (`201`), resto (`409`)** |

### 5.2 Español Estructurado: Consolidación de 8 Mesas y Proclamación

```text
INICIO ConsolidarResultados(proceso_id)
  OBTENER todas las mesas de Quito (4) y El Valle (4) del proceso
  PARA CADA mesa EN mesas HACER
    Contar papeletas válidas, blancos y nulos de PRESIDENTE en mesa
    Contar votos por candidato a PRESIDENTE en mesa
    Contar papeletas válidas, blancos y nulos de DIRECTORES en mesa
    Contar marcas individuales por candidato a DIRECTOR en mesa
  FIN PARA
  SUMAR resultados por sede (Quito = Mesas 1..4; El Valle = Mesas 1..4)
  SUMAR consolidado general (Total = Quito + El Valle = Suma de 8 Mesas)
  ORDENAR presidentes por votos DESC:
    SI mayor votación es única ENTONCES marcar GANADOR_DEFINIDO
    SI NO marcar EMPATE_REQUIERE_DEFINICION
  ORDENAR directores por votos DESC:
    SI votos[8] > votos[9] ENTONCES proclamar posiciones 1..8 como ELECTO
    SI NO marcar posiciones > votos[8] como ELECTO y empatados en votos[8] como EMPATE_EN_CORTE_ESCANOS
FIN
```
