import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '8h' });
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}

export function attachOptionalUser(req, _res, next) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      req.user = verifyToken(header.slice(7));
    } catch {
      req.user = null;
    }
  } else {
    req.user = null;
  }
  next();
}

export function requireAuth(roles = []) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Autenticación requerida.' });
    }
    try {
      const decoded = verifyToken(header.slice(7));
      if (roles.length > 0 && !roles.includes(decoded.role)) {
        return res.status(403).json({ error: 'No tiene permisos para ejecutar esta acción.' });
      }
      req.user = decoded;
      next();
    } catch {
      return res.status(401).json({ error: 'Sesión expirada o token inválido.' });
    }
  };
}
