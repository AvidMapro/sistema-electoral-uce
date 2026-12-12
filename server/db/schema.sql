PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS usuarios_admin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  nombre_completo TEXT NOT NULL,
  rol TEXT NOT NULL CHECK(rol IN ('ADMIN', 'OPERADOR_MESA')),
  password_hash TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS procesos_electorales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  fecha_inicio TEXT NOT NULL,
  fecha_fin TEXT NOT NULL,
  estado TEXT NOT NULL CHECK(estado IN ('CONFIGURACION', 'ABIERTO', 'CERRADO')) DEFAULT 'CONFIGURACION',
  cupos_directores INTEGER NOT NULL DEFAULT 8 CHECK(cupos_directores >= 1),
  permite_voto_parcial_directores INTEGER NOT NULL DEFAULT 0 CHECK(permite_voto_parcial_directores IN (0, 1)),
  activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0, 1)),
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sedes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER NOT NULL REFERENCES procesos_electorales(id) ON DELETE CASCADE,
  codigo TEXT NOT NULL,
  nombre TEXT NOT NULL,
  ciudad TEXT NOT NULL,
  direccion TEXT NOT NULL DEFAULT '',
  UNIQUE(proceso_id, codigo)
);

CREATE TABLE IF NOT EXISTS mesas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sede_id INTEGER NOT NULL REFERENCES sedes(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL CHECK(numero >= 1),
  nombre TEXT NOT NULL,
  letra_inicio TEXT NOT NULL,
  letra_fin TEXT NOT NULL,
  estado TEXT NOT NULL CHECK(estado IN ('ABIERTA', 'CERRADA')) DEFAULT 'ABIERTA',
  UNIQUE(sede_id, numero)
);

CREATE TABLE IF NOT EXISTS listas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER NOT NULL REFERENCES procesos_electorales(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL CHECK(numero >= 1),
  nombre TEXT NOT NULL,
  siglas TEXT NOT NULL DEFAULT '',
  eslogan TEXT NOT NULL DEFAULT '',
  color_hex TEXT NOT NULL DEFAULT '#2563eb',
  propuestas TEXT NOT NULL DEFAULT '[]',
  UNIQUE(proceso_id, numero)
);

CREATE TABLE IF NOT EXISTS candidatos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lista_id INTEGER NOT NULL REFERENCES listas(id) ON DELETE CASCADE,
  dignidad TEXT NOT NULL CHECK(dignidad IN ('PRESIDENTE', 'DIRECTOR')),
  codigo_referencia TEXT NOT NULL DEFAULT '',
  orden INTEGER NOT NULL DEFAULT 1,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  cargo_etiqueta TEXT NOT NULL DEFAULT '',
  biografia TEXT NOT NULL DEFAULT '',
  propuesta_clave TEXT NOT NULL DEFAULT '',
  foto_url TEXT NOT NULL DEFAULT ''
);

-- Identidad del padrón electoral (SEPARADO de la urna de votos)
CREATE TABLE IF NOT EXISTS padron_votantes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER NOT NULL REFERENCES procesos_electorales(id) ON DELETE CASCADE,
  cedula TEXT NOT NULL,
  nombres TEXT NOT NULL,
  apellidos TEXT NOT NULL,
  correo TEXT NOT NULL DEFAULT '',
  sede_id INTEGER NOT NULL REFERENCES sedes(id),
  mesa_id INTEGER NOT NULL REFERENCES mesas(id),
  password_hash TEXT NOT NULL,
  habilitado INTEGER NOT NULL DEFAULT 1 CHECK(habilitado IN (0, 1)),
  ha_votado INTEGER NOT NULL DEFAULT 0 CHECK(ha_votado IN (0, 1)),
  UNIQUE(proceso_id, cedula)
);

-- Control de participación única y comprobante (SIN FK ni vínculo a votos_anonimos)
CREATE TABLE IF NOT EXISTS participacion_comprobantes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER NOT NULL REFERENCES procesos_electorales(id) ON DELETE CASCADE,
  votante_id INTEGER NOT NULL REFERENCES padron_votantes(id) ON DELETE CASCADE,
  mesa_id INTEGER NOT NULL REFERENCES mesas(id),
  codigo_comprobante TEXT NOT NULL UNIQUE,
  emitido_fecha TEXT NOT NULL,
  UNIQUE(proceso_id, votante_id)
);

-- Urna digital anónima (SIN votante_id, SIN cedula, SIN comprobante, SIN timestamp correlacionable)
CREATE TABLE IF NOT EXISTS votos_anonimos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER NOT NULL REFERENCES procesos_electorales(id) ON DELETE CASCADE,
  mesa_id INTEGER NOT NULL REFERENCES mesas(id),
  tipo_presidente TEXT NOT NULL CHECK(tipo_presidente IN ('VALIDO', 'BLANCO', 'NULO')),
  candidato_presidente_id INTEGER REFERENCES candidatos(id),
  tipo_directores TEXT NOT NULL CHECK(tipo_directores IN ('VALIDO', 'BLANCO', 'NULO')),
  origen TEXT NOT NULL CHECK(origen IN ('VOTO_DIRECTO', 'SIMULACION')) DEFAULT 'VOTO_DIRECTO'
);

-- Marcas de directores por papeleta anónima (permite voto cruzado entre listas e impide duplicados)
CREATE TABLE IF NOT EXISTS voto_directores_anonimos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  voto_id INTEGER NOT NULL REFERENCES votos_anonimos(id) ON DELETE CASCADE,
  candidato_id INTEGER NOT NULL REFERENCES candidatos(id),
  UNIQUE(voto_id, candidato_id)
);

-- Auditoría administrativa (nunca registra preferencias de voto)
CREATE TABLE IF NOT EXISTS auditoria_eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  proceso_id INTEGER,
  actor TEXT NOT NULL,
  accion TEXT NOT NULL,
  detalle TEXT NOT NULL DEFAULT '',
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_mesas_sede ON mesas(sede_id);
CREATE INDEX IF NOT EXISTS idx_candidatos_lista ON candidatos(lista_id);
CREATE INDEX IF NOT EXISTS idx_padron_cedula ON padron_votantes(proceso_id, cedula);
CREATE INDEX IF NOT EXISTS idx_votos_proceso_mesa ON votos_anonimos(proceso_id, mesa_id);
CREATE INDEX IF NOT EXISTS idx_voto_dir_voto ON voto_directores_anonimos(voto_id);
CREATE INDEX IF NOT EXISTS idx_voto_dir_cand ON voto_directores_anonimos(candidato_id);
