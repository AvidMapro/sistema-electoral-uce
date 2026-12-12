const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Normaliza un apellido o letra eliminando tildes y convirtiendo a mayúscula.
 * La letra Ñ se mapea a N para mantener continuidad estándar A-Z en rangos de mesas.
 */
export function normalizeInitialLetter(text) {
  if (!text || typeof text !== 'string') return '';
  const cleaned = text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  const match = cleaned.match(/[A-Z]/);
  return match ? match[0] : '';
}

export function letterIndex(letter) {
  const norm = normalizeInitialLetter(letter);
  return ALPHABET.indexOf(norm);
}

/**
 * Valida que los rangos de mesas de una sede cubran A-Z de forma completa,
 * ordenada, contigua y sin solapamientos.
 */
export function validateMesaRanges(mesas) {
  if (!Array.isArray(mesas) || mesas.length === 0) {
    return { valid: false, error: 'Debe configurar al menos una mesa para la sede.' };
  }

  const normalized = mesas
    .map((m, idx) => ({
      numero: Number(m.numero ?? idx + 1),
      inicio: normalizeInitialLetter(m.letra_inicio),
      fin: normalizeInitialLetter(m.letra_fin),
    }))
    .sort((a, b) => letterIndex(a.inicio) - letterIndex(b.inicio));

  for (const m of normalized) {
    const startIdx = letterIndex(m.inicio);
    const endIdx = letterIndex(m.fin);
    if (startIdx < 0 || endIdx < 0) {
      return { valid: false, error: `La Mesa ${m.numero} tiene letras de rango inválidas.` };
    }
    if (startIdx > endIdx) {
      return {
        valid: false,
        error: `En la Mesa ${m.numero}, la letra inicial (${m.inicio}) no puede ser posterior a la final (${m.fin}).`,
      };
    }
  }

  if (letterIndex(normalized[0].inicio) !== 0) {
    return {
      valid: false,
      error: `Los rangos de la sede deben iniciar en la letra A (actualmente inicia en ${normalized[0].inicio}).`,
    };
  }

  for (let i = 1; i < normalized.length; i++) {
    const prevEnd = letterIndex(normalized[i - 1].fin);
    const currStart = letterIndex(normalized[i].inicio);
    if (currStart <= prevEnd) {
      return {
        valid: false,
        error: `Existe solapamiento entre Mesa ${normalized[i - 1].numero} (${normalized[i - 1].inicio}-${normalized[i - 1].fin}) y Mesa ${normalized[i].numero} (${normalized[i].inicio}-${normalized[i].fin}).`,
      };
    }
    if (currStart > prevEnd + 1) {
      const missingFrom = ALPHABET[prevEnd + 1];
      const missingTo = ALPHABET[currStart - 1];
      return {
        valid: false,
        error: `Existen letras sin asignar entre Mesa ${normalized[i - 1].numero} y Mesa ${normalized[i].numero} (${missingFrom}${missingFrom === missingTo ? '' : `-${missingTo}`}).`,
      };
    }
  }

  const last = normalized[normalized.length - 1];
  if (letterIndex(last.fin) !== ALPHABET.length - 1) {
    return {
      valid: false,
      error: `Los rangos de la sede deben cubrir hasta la letra Z (actualmente termina en ${last.fin}).`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Encuentra la mesa correspondiente para un apellido dado dentro de la lista de mesas de una sede.
 */
export function findMesaForApellido(mesas, apellidos) {
  const initial = normalizeInitialLetter(apellidos);
  const idx = letterIndex(initial);
  if (idx < 0) return null;

  return (
    mesas.find((mesa) => {
      const start = letterIndex(mesa.letra_inicio);
      const end = letterIndex(mesa.letra_fin);
      return idx >= start && idx <= end;
    }) || null
  );
}
