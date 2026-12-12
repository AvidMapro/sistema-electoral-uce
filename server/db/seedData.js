import bcrypt from 'bcryptjs';
import { findMesaForApellido } from '../services/alphabetService.js';

function makeAvatarDataUri(initials, bgHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgHex}"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="80" fill="url(#g)"/>
    <text x="80" y="94" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="54" font-weight="700" fill="#ffffff" text-anchor="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function initialsOf(nombres, apellidos) {
  const n = (nombres || '').trim()[0] || 'C';
  const a = (apellidos || '').trim()[0] || 'E';
  return `${n}${a}`.toUpperCase();
}

export const LISTAS_DEMO = [
  {
    numero: 1,
    nombre: 'Movimiento Innovación Académica',
    siglas: 'MIA',
    eslogan: 'Tecnología abierta, excelencia académica y transparencia estudiantil.',
    color_hex: '#2563eb',
    propuestas: [
      'Modernización de laboratorios de cómputo con acceso extendido hasta las 21h00.',
      'Plataforma de tutorías pares gratuitas para materias críticas de los primeros semestres.',
      'Rendición de cuentas trimestral pública del presupuesto estudiantil.',
      'Convenios de prácticas preprofesionales con empresas de desarrollo de software.',
    ],
    presidente: {
      codigo_referencia: 'CARLOS',
      nombres: 'Carlos Andrés',
      apellidos: 'Mendoza Castro',
      biografia: 'Estudiante de 8.º semestre de Sistemas de Información, representante de proyectos de código abierto.',
      propuesta_clave: 'Impulsar laboratorios abiertos 24/7 y transparencia presupuestaria en tiempo real.',
    },
    directores: [
      { codigo: 'D1', nombres: 'Daniela', apellidos: 'Ríos Paredes', propuesta: 'Tutorías académicas y bancos de ejercicios verificados.' },
      { codigo: 'D2', nombres: 'David', apellidos: 'Cevallos Ortiz', propuesta: 'Actualización de equipamiento en laboratorios de redes.' },
      { codigo: 'D3', nombres: 'Diana', apellidos: 'Torres Molina', propuesta: 'Programa de becas de conectividad para estudiantes.' },
      { codigo: 'D4', nombres: 'Diego', apellidos: 'Herrera Vega', propuesta: 'Hackatones semestrales interfacultades con mentoría.' },
      { codigo: 'D5', nombres: 'Doménica', apellidos: 'Cruz Alcívar', propuesta: 'Bienestar estudiantil y acompañamiento psicológico.' },
      { codigo: 'D6', nombres: 'Darío', apellidos: 'Morales Tapia', propuesta: 'Vinculación con comunidades rurales mediante software libre.' },
      { codigo: 'D7', nombres: 'Sofía', apellidos: 'Vargas Zambrano', propuesta: 'Feria anual de empleabilidad y prácticas preprofesionales.' },
      { codigo: 'D8', nombres: 'Sebastián', apellidos: 'Núñez Jaramillo', propuesta: 'Digitalización de trámites estudiantiles sin filas.' },
    ],
  },
  {
    numero: 2,
    nombre: 'Alianza Estudiantil Democrática',
    siglas: 'AED',
    eslogan: 'Participación real, inclusión en ambas sedes y representación cercana.',
    color_hex: '#059669',
    propuestas: [
      'Equidad de servicios académicos y biblioteca digital entre Sede Quito y Sede El Valle.',
      'Asambleas estudiantiles abiertas cada mes con votación vinculante.',
      'Fondo solidario para libros técnicos, certificaciones y movilidad académica.',
      'Espacios de estudio colaborativo climatizados y con Wi-Fi de alta capacidad.',
    ],
    presidente: {
      codigo_referencia: 'MARIA',
      nombres: 'María Belén',
      apellidos: 'Paredes Villacís',
      biografia: 'Estudiante de 7.º semestre, coordinadora de voluntariado universitario y clubes de debate.',
      propuesta_clave: 'Garantizar igualdad de oportunidades y recursos entre Sede Quito y Sede El Valle.',
    },
    directores: [
      { codigo: 'A1', nombres: 'Andrés', apellidos: 'Molina Suárez', propuesta: 'Transporte intercampus coordinado Quito – El Valle.' },
      { codigo: 'A2', nombres: 'Andrea', apellidos: 'Castillo Romero', propuesta: 'Biblioteca técnica compartida y licencias educativas.' },
      { codigo: 'A3', nombres: 'Alejandro', apellidos: 'Viteri Loor', propuesta: 'Talleres gratuitos de preparación para certificaciones Cloud.' },
      { codigo: 'A4', nombres: 'Adriana', apellidos: 'Benítez Flores', propuesta: 'Espacios seguros e inclusión para estudiantes con discapacidad.' },
      { codigo: 'A5', nombres: 'Mateo', apellidos: 'Guerrero Ponce', propuesta: 'Torneos deportivos y culturales integradores.' },
      { codigo: 'A6', nombres: 'Marcela', apellidos: 'Ortega Silva', propuesta: 'Comedor estudiantil con menús accesibles y nutritivos.' },
      { codigo: 'A7', nombres: 'Martín', apellidos: 'Flores Cedeño', propuesta: 'Observatorio estudiantil de calidad docente.' },
      { codigo: 'A8', nombres: 'Melany', apellidos: 'Romero Acosta', propuesta: 'Fondo de apoyo para ponencias en congresos nacionales.' },
    ],
  },
  {
    numero: 3,
    nombre: 'Frente Universitario Progresista',
    siglas: 'FUP',
    eslogan: 'Ciencia, investigación aplicada y defensa firme de los derechos estudiantiles.',
    color_hex: '#d97706',
    propuestas: [
      'Semilleros de investigación en Inteligencia Artificial, Ciberseguridad y Datos.',
      'Defensoría estudiantil ágil para revisión justa de calificaciones y horarios.',
      'Ampliación de cupos en asignaturas de alta demanda.',
      'Certificados de participación reconocidos para proyectos de extensión.',
    ],
    presidente: {
      codigo_referencia: 'LUIS',
      nombres: 'Luis Fernando',
      apellidos: 'Andrade Proaño',
      biografia: 'Estudiante de 9.º semestre, ayudante de cátedra en Bases de Datos e Ingeniería de Software.',
      propuesta_clave: 'Fortalecer semilleros de investigación y ampliar cupos en materias cuello de botella.',
    },
    directores: [
      { codigo: 'B1', nombres: 'Bryan', apellidos: 'Salazar Mena', propuesta: 'Semillero de ciberseguridad y auditoría ética.' },
      { codigo: 'B2', nombres: 'Belén', apellidos: 'Espinosa Lara', propuesta: 'Defensoría estudiantil transparente en procesos de recalificación.' },
      { codigo: 'B3', nombres: 'Bruno', apellidos: 'Cárdenas Mejía', propuesta: 'Laboratorios de prototipado e IoT con préstamos de kits.' },
      { codigo: 'B4', nombres: 'Brenda', apellidos: 'León Galarza', propuesta: 'Revista estudiantil indexada de ingeniería aplicada.' },
      { codigo: 'B5', nombres: 'Benjamín', apellidos: 'Vera Ibarra', propuesta: 'Cursos intersemestrales gratuitos de nivelación.' },
      { codigo: 'B6', nombres: 'Bárbara', apellidos: 'Medina Reyes', propuesta: 'Protocolos ágiles contra el acoso y convivencia respetuosa.' },
      { codigo: 'B7', nombres: 'Bernardo', apellidos: 'Luna Pacheco', propuesta: 'Optimización de horarios para estudiantes que trabajan.' },
      { codigo: 'B8', nombres: 'Beatriz', apellidos: 'Ramos Carrillo', propuesta: 'Red de egresados mentores para titulación.' },
    ],
  },
  {
    numero: 4,
    nombre: 'Colectivo Transformación Digital',
    siglas: 'CTD',
    eslogan: 'Gestión ágil, campus inteligente y soluciones medibles desde el primer día.',
    color_hex: '#7c3aed',
    propuestas: [
      'Aplicación estudiantil unificada para horarios, aulas, notas y avisos.',
      'Incubadora de emprendimientos tecnológicos liderados por estudiantes.',
      'Espacios de coworking con energía solar y conectividad redundante.',
      'Presupuesto participativo decidido mediante encuestas verificadas.',
    ],
    presidente: {
      codigo_referencia: 'DIEGO',
      nombres: 'Diego Alejandro',
      apellidos: 'Salazar Montalvo',
      biografia: 'Estudiante de 8.º semestre, fundador del club de desarrollo web y arquitectura en la nube.',
      propuesta_clave: 'Construir un campus conectado e incubadora de proyectos tecnológicos estudiantiles.',
    },
    directores: [
      { codigo: 'E1', nombres: 'Estefanía', apellidos: 'Rojas Valdivieso', propuesta: 'Incubadora universitaria de startups y proyectos MVP.' },
      { codigo: 'E2', nombres: 'Eduardo', apellidos: 'Cabrera Muñoz', propuesta: 'Red Wi-Fi redundante en patios y aulas de ambas sedes.' },
      { codigo: 'E3', nombres: 'Elena', apellidos: 'Guzmán Freire', propuesta: 'Programa Mujeres en STEM con mentorías técnicas.' },
      { codigo: 'E4', nombres: 'Emilio', apellidos: 'Navas Sandoval', propuesta: 'Portal abierto de seguimiento de metas de la directiva.' },
      { codigo: 'E5', nombres: 'Erika', apellidos: 'Peña Domínguez', propuesta: 'Talleres prácticos de UI/UX y diseño centrado en el usuario.' },
      { codigo: 'E6', nombres: 'Esteban', apellidos: 'Chávez Quintero', propuesta: 'Infraestructura de servidores estudiantiles para despliegues.' },
      { codigo: 'E7', nombres: 'Eva', apellidos: 'Delgado Brito', propuesta: 'Campañas de sostenibilidad y reciclaje electrónico.' },
      { codigo: 'E8', nombres: 'Ernesto', apellidos: 'Paz Villalba', propuesta: 'Alianzas con comunidades tech de Quito y El Valle.' },
    ],
  },
];

const MESAS_DEF = [
  { numero: 1, nombre: 'Mesa 1', letra_inicio: 'A', letra_fin: 'C' },
  { numero: 2, nombre: 'Mesa 2', letra_inicio: 'D', letra_fin: 'J' },
  { numero: 3, nombre: 'Mesa 3', letra_inicio: 'K', letra_fin: 'Q' },
  { numero: 4, nombre: 'Mesa 4', letra_inicio: 'R', letra_fin: 'Z' },
];

const VOTANTES_DEMO = [
  // Sede Quito (16 votantes: 4 por cada mesa A-C, D-J, K-Q, R-Z)
  { cedula: '1710000001', nombres: 'Lucía Fernanda', apellidos: 'Alvarado Gómez', sede: 'QUITO' },
  { cedula: '1710000002', nombres: 'José Miguel', apellidos: 'Benítez Castro', sede: 'QUITO' },
  { cedula: '1710000003', nombres: 'Erick Santiago', apellidos: 'Cuji Morales', sede: 'QUITO' },
  { cedula: '1710000004', nombres: 'Camila Sofía', apellidos: 'Cárdenas León', sede: 'QUITO' },

  { cedula: '1710000005', nombres: 'Mateo Nicolás', apellidos: 'Díaz Herrera', sede: 'QUITO' },
  { cedula: '1710000006', nombres: 'Valeria Isabel', apellidos: 'Espinosa Ruiz', sede: 'QUITO' },
  { cedula: '1710000007', nombres: 'Daniel Eduardo', apellidos: 'Flores Paredes', sede: 'QUITO' },
  { cedula: '1710000008', nombres: 'Paula Andrea', apellidos: 'Jaramillo Silva', sede: 'QUITO' },

  { cedula: '1710000009', nombres: 'Kevin Alexander', apellidos: 'Keller Torres', sede: 'QUITO' },
  { cedula: '1710000010', nombres: 'Anthony Gabriel', apellidos: 'Manangón Pérez', sede: 'QUITO' },
  { cedula: '1710000011', nombres: 'Gabriela Alejandra', apellidos: 'Quiroz Vega', sede: 'QUITO' },
  { cedula: '1710000012', nombres: 'Sebastián Andrés', apellidos: 'Paredes Ortiz', sede: 'QUITO' },

  { cedula: '1710000013', nombres: 'Sofía Valentina', apellidos: 'Rojas Mendoza', sede: 'QUITO' },
  { cedula: '1710000014', nombres: 'Cristian David', apellidos: 'Salazar Cruz', sede: 'QUITO' },
  { cedula: '1710000015', nombres: 'Zamir Andrés', apellidos: 'Villalba Romero', sede: 'QUITO' },
  { cedula: '1710000016', nombres: 'Natalia Carolina', apellidos: 'Zambrano Luna', sede: 'QUITO' },

  // Sede El Valle (16 votantes: 4 por cada mesa A-C, D-J, K-Q, R-Z)
  { cedula: '1720000001', nombres: 'Camila Belén', apellidos: 'Aguilar Viteri', sede: 'EL_VALLE' },
  { cedula: '1720000002', nombres: 'Diego Fernando', apellidos: 'Brito Cabrera', sede: 'EL_VALLE' },
  { cedula: '1720000003', nombres: 'Karla Patricia', apellidos: 'Cevallos Navas', sede: 'EL_VALLE' },
  { cedula: '1720000004', nombres: 'Jorge Luis', apellidos: 'Chávez Delgado', sede: 'EL_VALLE' },

  { cedula: '1720000005', nombres: 'Fernanda Nicole', apellidos: 'Domínguez Peña', sede: 'EL_VALLE' },
  { cedula: '1720000006', nombres: 'Esteban Mauricio', apellidos: 'Freire Guzmán', sede: 'EL_VALLE' },
  { cedula: '1720000007', nombres: 'Andrea Carolina', apellidos: 'Guerrero Molina', sede: 'EL_VALLE' },
  { cedula: '1720000008', nombres: 'Ricardo Javier', apellidos: 'Ibarra Ponce', sede: 'EL_VALLE' },

  { cedula: '1720000009', nombres: 'Mónica Elizabeth', apellidos: 'Lara Andrade', sede: 'EL_VALLE' },
  { cedula: '1720000010', nombres: 'Luis Alberto', apellidos: 'Medina Carrillo', sede: 'EL_VALLE' },
  { cedula: '1720000011', nombres: 'Johanna Estefanía', apellidos: 'Ortega Reyes', sede: 'EL_VALLE' },
  { cedula: '1720000012', nombres: 'David Israel', apellidos: 'Quintero Loor', sede: 'EL_VALLE' },

  { cedula: '1720000013', nombres: 'Melissa Abigail', apellidos: 'Ramos Suárez', sede: 'EL_VALLE' },
  { cedula: '1720000014', nombres: 'Bryan Patricio', apellidos: 'Sandoval Tapia', sede: 'EL_VALLE' },
  { cedula: '1720000015', nombres: 'Tatiana Maribel', apellidos: 'Torres Galarza', sede: 'EL_VALLE' },
  { cedula: '1720000016', nombres: 'Andrés Felipe', apellidos: 'Vargas Proaño', sede: 'EL_VALLE' },
];

export function seedDatabase(db, { reset = false } = {}) {
  const existing = db.get('SELECT COUNT(*) AS count FROM procesos_electorales');
  if (existing && existing.count > 0 && !reset) {
    return { seeded: false, message: 'Base de datos ya inicializada.' };
  }

  const adminHash = bcrypt.hashSync('Admin2026!', 10);
  const operatorHash = bcrypt.hashSync('Mesa2026!', 10);
  const voterHash = bcrypt.hashSync('Voto2026!', 10);

  const now = new Date();
  const start = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const end = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString();

  db.transaction(() => {
    if (reset) {
      db.run('DELETE FROM voto_directores_anonimos');
      db.run('DELETE FROM votos_anonimos');
      db.run('DELETE FROM participacion_comprobantes');
      db.run('DELETE FROM padron_votantes');
      db.run('DELETE FROM candidatos');
      db.run('DELETE FROM listas');
      db.run('DELETE FROM mesas');
      db.run('DELETE FROM sedes');
      db.run('DELETE FROM procesos_electorales');
      db.run('DELETE FROM auditoria_eventos');
      db.run('DELETE FROM usuarios_admin');
    }

    // 1. Usuarios administrativos
    db.run(
      `INSERT OR IGNORE INTO usuarios_admin (username, nombre_completo, rol, password_hash)
       VALUES (?, ?, ?, ?)`,
      ['admin', 'Tribunal Electoral — Administrador General', 'ADMIN', adminHash]
    );
    db.run(
      `INSERT OR IGNORE INTO usuarios_admin (username, nombre_completo, rol, password_hash)
       VALUES (?, ?, ?, ?)`,
      ['operador', 'Operador de Mesa Electoral', 'OPERADOR_MESA', operatorHash]
    );

    // 2. Proceso electoral activo
    const procRes = db.run(
      `INSERT INTO procesos_electorales
       (nombre, descripcion, fecha_inicio, fecha_fin, estado, cupos_directores, permite_voto_parcial_directores, activo)
       VALUES (?, ?, ?, ?, 'ABIERTO', 8, 0, 1)`,
      [
        'Elecciones Generales de Representantes Estudiantiles 2026–2027',
        'Proceso electoral universitario para elegir 1 Presidente y 8 Directores con voto cruzado entre listas, en las sedes Quito y El Valle (4 mesas por sede).',
        start,
        end,
      ]
    );
    const procesoId = procRes.lastInsertRowid;

    // 3. Sedes y 4 mesas por sede (8 mesas totales)
    const sedeQuitoId = db.run(
      `INSERT INTO sedes (proceso_id, codigo, nombre, ciudad, direccion)
       VALUES (?, 'QUITO', 'Sede Quito', 'Quito', 'Campus Universitario Central — Av. América')`,
      [procesoId]
    ).lastInsertRowid;

    const sedeValleId = db.run(
      `INSERT INTO sedes (proceso_id, codigo, nombre, ciudad, direccion)
       VALUES (?, 'EL_VALLE', 'Sede El Valle', 'El Valle (Amaguaña)', 'Campus Sur — Sector El Valle / Amaguaña')`,
      [procesoId]
    ).lastInsertRowid;

    const mesasPorSede = { QUITO: [], EL_VALLE: [] };
    for (const [codigo, sedeId] of [
      ['QUITO', sedeQuitoId],
      ['EL_VALLE', sedeValleId],
    ]) {
      for (const m of MESAS_DEF) {
        const mesaId = db.run(
          `INSERT INTO mesas (sede_id, numero, nombre, letra_inicio, letra_fin, estado)
           VALUES (?, ?, ?, ?, ?, 'ABIERTA')`,
          [sedeId, m.numero, m.nombre, m.letra_inicio, m.letra_fin]
        ).lastInsertRowid;
        mesasPorSede[codigo].push({ id: mesaId, sedeId, ...m });
      }
    }

    // 4. Listas y candidatos (4 listas x [1 Presidente + 8 Directores] = 36 candidatos)
    for (const lista of LISTAS_DEMO) {
      const listaId = db.run(
        `INSERT INTO listas (proceso_id, numero, nombre, siglas, eslogan, color_hex, propuestas)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          procesoId,
          lista.numero,
          lista.nombre,
          lista.siglas,
          lista.eslogan,
          lista.color_hex,
          JSON.stringify(lista.propuestas),
        ]
      ).lastInsertRowid;

      const p = lista.presidente;
      db.run(
        `INSERT INTO candidatos
         (lista_id, dignidad, codigo_referencia, orden, nombres, apellidos, cargo_etiqueta, biografia, propuesta_clave, foto_url)
         VALUES (?, 'PRESIDENTE', ?, 1, ?, ?, 'Candidato a Presidente', ?, ?, ?)`,
        [
          listaId,
          p.codigo_referencia,
          p.nombres,
          p.apellidos,
          p.biografia,
          p.propuesta_clave,
          makeAvatarDataUri(initialsOf(p.nombres, p.apellidos), lista.color_hex),
        ]
      );

      lista.directores.forEach((d, idx) => {
        db.run(
          `INSERT INTO candidatos
           (lista_id, dignidad, codigo_referencia, orden, nombres, apellidos, cargo_etiqueta, biografia, propuesta_clave, foto_url)
           VALUES (?, 'DIRECTOR', ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            listaId,
            d.codigo,
            idx + 1,
            d.nombres,
            d.apellidos,
            `Director ${idx + 1} (${d.codigo})`,
            `Postulante a Director por ${lista.nombre} (${lista.siglas}).`,
            d.propuesta,
            makeAvatarDataUri(initialsOf(d.nombres, d.apellidos), lista.color_hex),
          ]
        );
      });
    }

    // 5. Padrón de votantes demo (32 estudiantes repartidos en las 8 mesas)
    for (const v of VOTANTES_DEMO) {
      const sedeMesas = mesasPorSede[v.sede];
      const mesa = findMesaForApellido(sedeMesas, v.apellidos);
      const sedeId = v.sede === 'QUITO' ? sedeQuitoId : sedeValleId;
      const correo = `${v.nombres.split(' ')[0].toLowerCase()}.${v.apellidos.split(' ')[0].toLowerCase()}@uce.edu.ec`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      db.run(
        `INSERT INTO padron_votantes
         (proceso_id, cedula, nombres, apellidos, correo, sede_id, mesa_id, password_hash, habilitado, ha_votado)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`,
        [procesoId, v.cedula, v.nombres, v.apellidos, correo, sedeId, mesa.id, voterHash]
      );
    }

    db.run(
      `INSERT INTO auditoria_eventos (proceso_id, actor, accion, detalle)
       VALUES (?, 'sistema', 'INICIALIZACION_DB', 'Datos iniciales cargados: 2 sedes, 8 mesas, 4 listas (36 candidatos) y 32 votantes de prueba.')`,
      [procesoId]
    );
  });

  return { seeded: true, message: 'Datos iniciales cargados correctamente.' };
}
