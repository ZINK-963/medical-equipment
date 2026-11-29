import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { readJson } from '../repositories/jsonRepository.js';

const cookieName = 'sina_session';
const cookieOptions = `Path=/api; HttpOnly; SameSite=Strict${config.isProduction ? '; Secure' : ''}`;

function getToken(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map(value => value.trim())
    .find(value => value.startsWith(`${cookieName}=`));
  return cookie ? cookie.slice(cookieName.length + 1) : '';
}

export function setAuthCookie(res, user) {
  const token = jwt.sign(
    { id: user.id, name: user.name, role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
  res.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; ${cookieOptions}; Max-Age=604800`);
}

export function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', `${cookieName}=; ${cookieOptions}; Max-Age=0`);
}

export async function optionalAuthenticate(req, res, next) {
  const token = getToken(req);
  if (!token) return next();
  let claims;
  try {
    claims = jwt.verify(token, config.jwtSecret);
  } catch {
    return res.status(401).json({ success: false, message: 'نشست شما معتبر نیست', code: 'INVALID_TOKEN' });
  }
  const user = (await readJson('users.json')).find(item => item.id === claims.id && item.active);
  if (!user) return res.status(401).json({ success: false, message: 'نشست شما معتبر نیست', code: 'INVALID_SESSION' });
  req.user = { id: user.id, name: user.name, role: user.role };
  return next();
}

export async function authenticate(req, res, next) {
  if (!getToken(req)) {
    return res.status(401).json({ success: false, message: 'احراز هویت الزامی است', code: 'UNAUTHORIZED' });
  }
  return optionalAuthenticate(req, res, next);
}

export function requireAdmin(req, res, next) {
  if (!req.user || !['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'دسترسی مدیریتی الزامی است', code: 'FORBIDDEN' });
  }
  next();
}
