#!/usr/bin/env node
/**
 * Pure Node.js local Supabase HTTP emulator for MoneyEstate.
 * Zero external npm dependencies (uses only node:http, node:fs, node:path, node:crypto, node:url).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SEED_PATH = path.join(ROOT_DIR, 'supabase', 'seed.json');
const GURGAON_SEED_PATH = path.join(ROOT_DIR, 'src', 'data', 'gurgaonSocieties.json');

const PORT = Number(process.env.MOCK_PORT || 54321);
const ADMIN_EMAIL = process.env.MOCK_ADMIN_EMAIL || 'admin@moneyestate.in';
const ADMIN_PASSWORD = process.env.MOCK_ADMIN_PASSWORD || 'MoneyEstate@2026';
const ADMIN_USER_ID = '00000000-0000-4000-8000-000000000001';
const JWT_SECRET = 'moneyestate-local-mock-secret-key';

const LEAD_SOURCES = new Set([
  'HOME_PAGE',
  'PROPERTY_PAGE',
  'VISIT_REQUEST',
  'CONTACT_PAGE',
  'SELL_PAGE',
  'SERVICES_PAGE',
]);
const LEAD_STATUSES = new Set(['NEW', 'CONTACTED', 'VISIT', 'CLOSED', 'LOST']);
const PROPERTY_STATUSES = new Set(['DRAFT', 'PUBLISHED', 'SOLD']);
const TRANSACTION_TYPES = new Set(['BUY', 'RENT']);
const PROPERTY_TYPES = new Set(['RESIDENTIAL', 'COMMERCIAL', 'PLOT', 'BUILDER_FLOOR']);
const AREA_UNITS = new Set(['sq.yd', 'sq.ft']);

/** @type {{ properties: any[], leads: any[], testimonials: any[], site_settings: any[], admin_users: any[] }} */
let db = loadSeed();
/** Customer accounts created through the public sign-up form (in memory only). */
/** @type {Map<string, { id: string, password: string, name: string }>} */
const customers = new Map();
/** @type {Map<string, { body: Buffer, contentType: string }>} */
const storageObjects = new Map();

function loadSeed() {
  const raw = fs.readFileSync(SEED_PATH, 'utf8');
  const parsed = JSON.parse(raw);

  let societies = [];
  let societyConfigs = [];
  if (fs.existsSync(GURGAON_SEED_PATH)) {
    const gRaw = JSON.parse(fs.readFileSync(GURGAON_SEED_PATH, 'utf8'));
    for (const s of gRaw.societies || []) {
      const { configs = [], ...societyFields } = s;
      societies.push({
        ...societyFields,
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
      });
      for (const cfg of configs) {
        societyConfigs.push({
          id: crypto.randomUUID(),
          society_id: societyFields.id,
          ...cfg,
        });
      }
    }
  }

  return {
    properties: structuredClone(parsed.properties || []),
    leads: structuredClone(parsed.leads || []),
    testimonials: structuredClone(parsed.testimonials || []),
    site_settings: structuredClone(parsed.site_settings || []),
    societies,
    society_configs: societyConfigs,
    shortlists: [],
    society_leads: [],
    admin_users: [
      {
        user_id: ADMIN_USER_ID,
        email: ADMIN_EMAIL,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ],
  };
}

function resetState() {
  db = loadSeed();
  customers.clear();
  storageObjects.clear();
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

function signJwt(payload) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  if (sig !== expected) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function buildCustomerUser(email, customer) {
  return {
    id: customer.id,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    email_confirmed_at: '2026-01-01T00:00:00.000Z',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: { full_name: customer.name },
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

function issueSession(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresIn = 3600;
  const accessToken = signJwt({
    sub: user.id,
    email: user.email,
    role: 'authenticated',
    aud: 'authenticated',
    iat: nowSec,
    exp: nowSec + expiresIn,
  });
  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at: nowSec + expiresIn,
    refresh_token: 'mock-refresh-token',
    user,
  };
}

function getAuthContext(req) {
  const auth = req.headers.authorization || '';
  if (!auth.toLowerCase().startsWith('bearer ')) {
    return { isAdmin: false, user: null };
  }
  const token = auth.slice(7).trim();
  const payload = verifyJwt(token);
  if (payload && payload.sub !== ADMIN_USER_ID) {
    const customer = [...customers.entries()].find(([, c]) => c.id === payload.sub);
    if (customer) {
      return { isAdmin: false, user: buildCustomerUser(customer[0], customer[1]) };
    }
  }
  if (!payload || payload.sub !== ADMIN_USER_ID) {
    return { isAdmin: false, user: null };
  }
  return {
    isAdmin: true,
    user: {
      id: ADMIN_USER_ID,
      aud: 'authenticated',
      role: 'authenticated',
      email: ADMIN_EMAIL,
      email_confirmed_at: '2026-01-01T00:00:00.000Z',
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { role: 'admin' },
      created_at: '2026-01-01T00:00:00.000Z',
      updated_at: '2026-01-01T00:00:00.000Z',
    },
  };
}

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'authorization, apikey, content-type, prefer, x-client-info, x-supabase-api-version, range, x-upsert, accept, accept-profile, content-profile'
  );
  res.setHeader('Access-Control-Expose-Headers', 'content-range, x-total-count');
}

function sendJson(res, status, data, extraHeaders = {}) {
  setCorsHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(data));
}

function sendEmpty(res, status, extraHeaders = {}) {
  setCorsHeaders(res);
  res.writeHead(status, extraHeaders);
  res.end();
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readRawBody(req);
  if (!buf.length) return {};
  return JSON.parse(buf.toString('utf8'));
}

function parsePrefer(headerVal) {
  const raw = String(headerVal || '');
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    returnRepresentation: parts.includes('return=representation'),
    countExact: parts.includes('count=exact'),
  };
}

function coerceLiteral(raw) {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  if (raw === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
  return raw;
}

function splitTopLevelCommas(str) {
  const out = [];
  let current = '';
  let depth = 0;
  for (const ch of str) {
    if (ch === '(' || ch === '{') depth++;
    if (ch === ')' || ch === '}') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

function matchesCondition(row, field, expr) {
  const val = row[field];
  if (expr.startsWith('eq.')) {
    const target = expr.slice(3);
    if (typeof val === 'boolean') return val === (target === 'true');
    if (typeof val === 'number') return val === Number(target);
    return String(val ?? '') === target;
  }
  if (expr.startsWith('neq.')) {
    const target = expr.slice(4);
    if (typeof val === 'boolean') return val !== (target === 'true');
    if (typeof val === 'number') return val !== Number(target);
    return String(val ?? '') !== target;
  }
  if (expr.startsWith('gt.')) {
    return Number(val) > Number(expr.slice(3));
  }
  if (expr.startsWith('gte.')) {
    return Number(val) >= Number(expr.slice(4));
  }
  if (expr.startsWith('lt.')) {
    return Number(val) < Number(expr.slice(3));
  }
  if (expr.startsWith('lte.')) {
    return Number(val) <= Number(expr.slice(4));
  }
  if (expr.startsWith('ilike.')) {
    const pattern = expr.slice(6).replace(/%/g, '.*').replace(/_/g, '.');
    return new RegExp(`^${pattern}$`, 'i').test(String(val ?? ''));
  }
  if (expr.startsWith('like.')) {
    const pattern = expr.slice(5).replace(/%/g, '.*').replace(/_/g, '.');
    return new RegExp(`^${pattern}$`).test(String(val ?? ''));
  }
  if (expr.startsWith('is.')) {
    const target = expr.slice(3);
    if (target === 'null') return val === null || val === undefined;
    if (target === 'true') return val === true;
    if (target === 'false') return val === false;
  }
  if (expr.startsWith('in.(') && expr.endsWith(')')) {
    const items = expr
      .slice(4, -1)
      .split(',')
      .map((s) => s.trim().replace(/^"|"$/g, ''));
    return items.includes(String(val));
  }
  if (expr.startsWith('cs.{') && expr.endsWith('}')) {
    const items = expr
      .slice(4, -1)
      .split(',')
      .map((s) => s.trim().replace(/^"|"$/g, ''))
      .filter(Boolean);
    return Array.isArray(val) && items.every((item) => val.includes(item));
  }
  return true;
}

function applyQueryFilters(rows, searchParams) {
  let result = [...rows];
  const reserved = new Set(['select', 'order', 'limit', 'offset']);

  for (const [key, value] of searchParams.entries()) {
    if (reserved.has(key)) continue;
    if (key === 'or') {
      const inner = value.startsWith('(') && value.endsWith(')') ? value.slice(1, -1) : value;
      const clauses = splitTopLevelCommas(inner);
      result = result.filter((row) =>
        clauses.some((clause) => {
          const dotIdx = clause.indexOf('.');
          if (dotIdx === -1) return true;
          const field = clause.slice(0, dotIdx);
          const expr = clause.slice(dotIdx + 1);
          return matchesCondition(row, field, expr);
        })
      );
      continue;
    }
    result = result.filter((row) => matchesCondition(row, key, value));
  }

  return result;
}

function applyOrder(rows, orderParam) {
  if (!orderParam) return rows;
  const specs = orderParam.split(',').map((part) => {
    const [col, dir = 'asc'] = part.trim().split('.');
    return { col, desc: dir === 'desc' };
  });
  return [...rows].sort((a, b) => {
    for (const { col, desc } of specs) {
      const av = a[col];
      const bv = b[col];
      if (av === bv) continue;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (av < bv) return desc ? 1 : -1;
      if (av > bv) return desc ? -1 : 1;
    }
    return 0;
  });
}

function projectColumns(rows, selectParam) {
  if (!selectParam || selectParam.trim() === '*') return rows;
  const cols = selectParam
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !s.includes('('));
  if (!cols.length || cols.includes('*')) return rows;
  return rows.map((row) => {
    const out = {};
    for (const col of cols) {
      if (Object.prototype.hasOwnProperty.call(row, col)) {
        out[col] = row[col];
      }
    }
    return out;
  });
}

function validateProperty(record, isUpdate = false) {
  if (!isUpdate || record.title !== undefined) {
    const t = String(record.title ?? '').trim();
    if (t.length < 5 || t.length > 160) return 'Title must be between 5 and 160 characters';
  }
  if (!isUpdate || record.slug !== undefined) {
    if (!String(record.slug ?? '').trim()) return 'Slug is required';
  }
  if (!isUpdate || record.status !== undefined) {
    if (!PROPERTY_STATUSES.has(record.status)) return 'Invalid property status';
  }
  if (!isUpdate || record.transaction_type !== undefined) {
    if (!TRANSACTION_TYPES.has(record.transaction_type)) return 'Invalid transaction_type';
  }
  if (!isUpdate || record.property_type !== undefined) {
    if (!PROPERTY_TYPES.has(record.property_type)) return 'Invalid property_type';
  }
  if (!isUpdate || record.price_amount !== undefined) {
    if (!(Number(record.price_amount) > 0)) return 'price_amount must be > 0';
  }
  if (!isUpdate || record.area_size !== undefined) {
    if (!(Number(record.area_size) > 0)) return 'area_size must be > 0';
  }
  if (!isUpdate || record.area_unit !== undefined) {
    if (!AREA_UNITS.has(record.area_unit)) return 'Invalid area_unit';
  }
  if (!isUpdate || record.description !== undefined) {
    if (String(record.description ?? '').trim().length < 10) {
      return 'Description must be at least 10 characters';
    }
  }
  return null;
}

function validateLeadInsert(payload) {
  const name = String(payload.name ?? '').trim();
  if (name.length < 2 || name.length > 120) {
    return { status: 400, code: '23514', message: 'Invalid lead name' };
  }
  const phone = String(payload.phone ?? '');
  if (!/^[0-9+\-\s()]{10,20}$/.test(phone)) {
    return { status: 400, code: '23514', message: 'Invalid phone number format' };
  }
  const message = String(payload.message ?? '');
  if (message.length > 2000) {
    return { status: 400, code: '23514', message: 'Message exceeds 2000 characters' };
  }
  if (!LEAD_SOURCES.has(payload.source)) {
    return { status: 400, code: '23514', message: 'Invalid lead source' };
  }
  if ((payload.honeypot ?? '') !== '') {
    return { status: 400, code: '23514', message: 'Honeypot check failed' };
  }
  if (payload.status !== undefined && payload.status !== 'NEW') {
    return { status: 403, code: '42501', message: 'new row violates row-level security policy for table "leads"' };
  }
  if (payload.notes !== undefined && payload.notes !== '') {
    return { status: 403, code: '42501', message: 'new row violates row-level security policy for table "leads"' };
  }

  // Rate limit: max 5 leads per normalized phone in the last 1 hour
  const normalizedPhone = phone.replace(/\D/g, '');
  const oneHourAgo = Date.now() - 3600_000;
  const recentCount = db.leads.filter((l) => {
    const lp = String(l.phone || '').replace(/\D/g, '');
    const ts = Date.parse(l.created_at);
    return lp === normalizedPhone && ts >= oneHourAgo;
  }).length;

  if (recentCount >= 5) {
    return { status: 429, code: 'P0001', message: 'Rate limit exceeded' };
  }

  return null;
}

function guessContentType(key) {
  const ext = path.extname(key).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  if (ext === '.gif') return 'image/gif';
  return 'application/octet-stream';
}

async function handleRest(req, res, urlObj, table) {
  if (!Object.prototype.hasOwnProperty.call(db, table)) {
    return sendJson(res, 404, { message: `Table '${table}' not found` });
  }

  const auth = getAuthContext(req);
  const prefer = parsePrefer(req.headers.prefer);
  const acceptSingle = String(req.headers.accept || '').includes('application/vnd.pgrst.object+json');
  const method = req.method || 'GET';

  // RLS checks
  if (!auth.isAdmin) {
    if (table === 'admin_users') {
      return sendJson(res, 403, { code: '42501', message: 'permission denied for table admin_users' });
    }
    if (table === 'leads' || table === 'society_leads') {
      if (method !== 'POST') {
        return sendJson(res, 403, { code: '42501', message: `permission denied for table ${table}` });
      }
      if (prefer.returnRepresentation) {
        return sendJson(res, 403, {
          code: '42501',
          message: `new row violates row-level security policy for table "${table}"`,
        });
      }
    } else if (table === 'shortlists') {
      if (!auth.user) {
        return sendJson(res, 401, { code: '42501', message: 'Authentication required for shortlists' });
      }
    } else if (method !== 'GET') {
      return sendJson(res, 403, {
        code: '42501',
        message: `new row violates row-level security policy for table "${table}"`,
      });
    }
  }

  if (method === 'GET') {
    let rows = [...db[table]];
    if (!auth.isAdmin) {
      if (table === 'properties') rows = rows.filter((r) => r.status === 'PUBLISHED');
      if (table === 'testimonials') rows = rows.filter((r) => r.is_published === true);
      if (table === 'shortlists' && auth.user) {
        rows = rows.filter((r) => r.user_id === auth.user.id);
      }
    }

    rows = applyQueryFilters(rows, urlObj.searchParams);
    rows = applyOrder(rows, urlObj.searchParams.get('order'));

    const total = rows.length;
    const offsetParam = Number(urlObj.searchParams.get('offset') || 0);
    const limitParam = urlObj.searchParams.get('limit');
    let start = offsetParam;
    let end = limitParam ? start + Number(limitParam) : rows.length;

    if (req.headers.range && /^bytes=\d+-\d+$/.test(req.headers.range) === false) {
      const m = String(req.headers.range).match(/^(\d+)-(\d+)$/);
      if (m) {
        start = Number(m[1]);
        end = Number(m[2]) + 1;
      }
    }

    const sliced = rows.slice(start, end);
    const selectParam = urlObj.searchParams.get('select');
    let projected = projectColumns(sliced, selectParam);
    if (table === 'societies' && selectParam && selectParam.includes('configs:society_configs')) {
      projected = projected.map((row) => ({
        ...row,
        configs: db.society_configs.filter((c) => c.society_id === row.id),
      }));
    }
    const headers = {};
    if (prefer.countExact) {
      headers['Content-Range'] = sliced.length
        ? `${start}-${start + sliced.length - 1}/${total}`
        : `*/${total}`;
    }

    if (acceptSingle) {
      if (projected.length !== 1) {
        return sendJson(res, 406, {
          code: 'PGRST116',
          details: `The result contains ${projected.length} rows`,
          message: 'JSON object requested, multiple (or no) rows returned',
        });
      }
      return sendJson(res, 200, projected[0], headers);
    }

    return sendJson(res, 200, projected, headers);
  }

  if (method === 'POST') {
    const body = await readJsonBody(req);
    const items = Array.isArray(body) ? body : [body];
    const now = new Date().toISOString();
    const inserted = [];

    for (const item of items) {
      if (table === 'leads') {
        const err = validateLeadInsert(item);
        if (err) {
          return sendJson(res, err.status, { code: err.code, message: err.message });
        }
        const record = {
          id: item.id || crypto.randomUUID(),
          name: String(item.name).trim(),
          phone: String(item.phone),
          message: String(item.message ?? ''),
          source: item.source,
          property_id: item.property_id ?? null,
          property_title: item.property_title ?? null,
          status: 'NEW',
          notes: '',
          honeypot: '',
          created_at: now,
          updated_at: now,
        };
        db.leads.unshift(record);
        inserted.push(record);
      } else if (table === 'society_leads') {
        const record = {
          id: item.id || crypto.randomUUID(),
          society_ids: Array.isArray(item.society_ids) ? item.society_ids : [],
          intent: item.intent || 'site_visit',
          budget_label: String(item.budget_label ?? ''),
          bhk_pref: String(item.bhk_pref ?? ''),
          name: String(item.name ?? '').trim(),
          phone: String(item.phone ?? ''),
          filter_context: item.filter_context ?? {},
          source_url: String(item.source_url ?? ''),
          status: 'new',
          notes: '',
          honeypot: '',
          created_at: now,
          updated_at: now,
        };
        db.society_leads.unshift(record);
        inserted.push(record);
      } else if (table === 'shortlists') {
        const userId = auth.user?.id ?? item.user_id;
        const existing = db.shortlists.find(
          (r) => r.user_id === userId && r.society_id === item.society_id,
        );
        if (existing) {
          inserted.push(existing);
        } else {
          const record = {
            id: item.id || crypto.randomUUID(),
            user_id: userId,
            society_id: item.society_id,
            notes: item.notes ?? '',
            created_at: now,
          };
          db.shortlists.push(record);
          inserted.push(record);
        }
      } else if (table === 'properties') {
        const record = {
          id: item.id || crypto.randomUUID(),
          slug: item.slug,
          title: item.title,
          status: item.status || 'DRAFT',
          transaction_type: item.transaction_type || 'BUY',
          property_type: item.property_type || 'RESIDENTIAL',
          price_amount: Number(item.price_amount),
          sector: item.sector || '',
          location: item.location || '',
          bedrooms: Number(item.bedrooms ?? 0),
          bathrooms: Number(item.bathrooms ?? 0),
          area_size: Number(item.area_size),
          area_unit: item.area_unit || 'sq.yd',
          possession_status: item.possession_status || 'Ready to Move',
          rera_id: item.rera_id ?? null,
          description: item.description || '',
          amenities: Array.isArray(item.amenities) ? item.amenities : [],
          images: Array.isArray(item.images) ? item.images : [],
          video_url: item.video_url ?? null,
          featured: Boolean(item.featured),
          is_sample: Boolean(item.is_sample),
          created_at: now,
          updated_at: now,
        };
        const errMsg = validateProperty(record, false);
        if (errMsg) return sendJson(res, 400, { code: '23514', message: errMsg });
        if (db.properties.some((p) => p.slug === record.slug)) {
          return sendJson(res, 409, { code: '23505', message: 'duplicate key value violates unique constraint "properties_slug_key"' });
        }
        db.properties.unshift(record);
        inserted.push(record);
      } else {
        const record = {
          id: item.id || crypto.randomUUID(),
          ...item,
          created_at: item.created_at || now,
          updated_at: now,
        };
        db[table].push(record);
        inserted.push(record);
      }
    }

    if (prefer.returnRepresentation) {
      const projected = projectColumns(inserted, urlObj.searchParams.get('select'));
      return sendJson(res, 201, acceptSingle ? projected[0] : projected);
    }
    return sendEmpty(res, 201);
  }

  if (method === 'PATCH') {
    const body = await readJsonBody(req);
    const matching = applyQueryFilters(db[table], urlObj.searchParams);
    const now = new Date().toISOString();
    const updated = [];

    for (const row of matching) {
      if (table === 'properties') {
        const errMsg = validateProperty(body, true);
        if (errMsg) return sendJson(res, 400, { code: '23514', message: errMsg });
      }
      if (table === 'leads' && body.status !== undefined && !LEAD_STATUSES.has(body.status)) {
        return sendJson(res, 400, { code: '23514', message: 'Invalid lead status' });
      }
      Object.assign(row, body);
      if (
        'updated_at' in row ||
        table === 'properties' ||
        table === 'leads' ||
        table === 'site_settings' ||
        table === 'societies' ||
        table === 'society_leads'
      ) {
        row.updated_at = now;
      }
      updated.push(row);
    }

    if (prefer.returnRepresentation) {
      const projected = projectColumns(updated, urlObj.searchParams.get('select'));
      return sendJson(res, 200, acceptSingle ? projected[0] : projected);
    }
    return sendEmpty(res, 204);
  }

  if (method === 'DELETE') {
    const matching = new Set(applyQueryFilters(db[table], urlObj.searchParams));
    const deleted = [];
    db[table] = db[table].filter((row) => {
      if (matching.has(row)) {
        deleted.push(row);
        return false;
      }
      return true;
    });
    if (prefer.returnRepresentation) {
      return sendJson(res, 200, deleted);
    }
    return sendEmpty(res, 204);
  }

  return sendJson(res, 405, { message: 'Method not allowed' });
}

async function handleStorage(req, res, pathname) {
  const publicPrefix = '/storage/v1/object/public/property-photos/';
  const authPrefix = '/storage/v1/object/property-photos/';
  const method = req.method || 'GET';

  if (method === 'GET' && pathname.startsWith(publicPrefix)) {
    const key = decodeURIComponent(pathname.slice(publicPrefix.length));
    const item = storageObjects.get(key);
    if (!item) {
      return sendJson(res, 404, { statusCode: '404', error: 'Not Found', message: 'Object not found' });
    }
    setCorsHeaders(res);
    res.writeHead(200, { 'Content-Type': item.contentType });
    res.end(item.body);
    return;
  }

  const auth = getAuthContext(req);
  if (!auth.isAdmin) {
    return sendJson(res, 403, { statusCode: '403', error: 'Unauthorized', message: 'Admin authentication required' });
  }

  if ((method === 'POST' || method === 'PUT') && pathname.startsWith(authPrefix)) {
    const key = decodeURIComponent(pathname.slice(authPrefix.length));
    const body = await readRawBody(req);
    const contentType = req.headers['content-type'] || guessContentType(key);
    storageObjects.set(key, { body, contentType });
    return sendJson(res, 200, { Id: key, Key: `property-photos/${key}` });
  }

  if (method === 'DELETE' && pathname.startsWith(authPrefix)) {
    const key = decodeURIComponent(pathname.slice(authPrefix.length));
    storageObjects.delete(key);
    return sendJson(res, 200, { message: 'Successfully deleted' });
  }

  if (method === 'DELETE' && pathname === '/storage/v1/object/property-photos') {
    const body = await readJsonBody(req);
    for (const prefix of body.prefixes || []) {
      storageObjects.delete(String(prefix).replace(/^property-photos\//, ''));
    }
    return sendJson(res, 200, []);
  }

  return sendJson(res, 404, { message: 'Storage route not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      return sendEmpty(res, 204);
    }

    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    if (req.method === 'GET' && pathname === '/__health') {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/__reset') {
      resetState();
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/auth/v1/token') {
      const grantType = urlObj.searchParams.get('grant_type');
      if (grantType !== 'password') {
        return sendJson(res, 400, { error: 'unsupported_grant_type', error_description: 'Only password grant is supported' });
      }
      const body = await readJsonBody(req);
      const customer = customers.get(String(body.email || '').toLowerCase());
      if (customer && customer.password === body.password) {
        return sendJson(res, 200, issueSession(buildCustomerUser(String(body.email).toLowerCase(), customer)));
      }
      if (body.email !== ADMIN_EMAIL || body.password !== ADMIN_PASSWORD) {
        return sendJson(res, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials' });
      }
      const nowSec = Math.floor(Date.now() / 1000);
      const expiresIn = 3600;
      const accessToken = signJwt({
        sub: ADMIN_USER_ID,
        email: ADMIN_EMAIL,
        role: 'authenticated',
        aud: 'authenticated',
        iat: nowSec,
        exp: nowSec + expiresIn,
      });
      const user = {
        id: ADMIN_USER_ID,
        aud: 'authenticated',
        role: 'authenticated',
        email: ADMIN_EMAIL,
        email_confirmed_at: '2026-01-01T00:00:00.000Z',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: { role: 'admin' },
        created_at: '2026-01-01T00:00:00.000Z',
        updated_at: '2026-01-01T00:00:00.000Z',
      };
      return sendJson(res, 200, {
        access_token: accessToken,
        token_type: 'bearer',
        expires_in: expiresIn,
        expires_at: nowSec + expiresIn,
        refresh_token: 'mock-refresh-token',
        user,
      });
    }

    if (req.method === 'POST' && pathname === '/auth/v1/signup') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || password.length < 8) {
        return sendJson(res, 422, { code: 422, msg: 'Password should be at least 8 characters.' });
      }
      if (customers.has(email) || email === ADMIN_EMAIL) {
        return sendJson(res, 422, { code: 422, msg: 'User already registered' });
      }
      const customer = {
        id: crypto.randomUUID(),
        password,
        name: String(body.data?.full_name || ''),
      };
      customers.set(email, customer);
      return sendJson(res, 200, issueSession(buildCustomerUser(email, customer)));
    }

    if (req.method === 'GET' && pathname === '/auth/v1/user') {
      const auth = getAuthContext(req);
      if (!auth.user) {
        return sendJson(res, 401, { message: 'Invalid JWT' });
      }
      return sendJson(res, 200, auth.user);
    }

    if (req.method === 'POST' && pathname === '/auth/v1/logout') {
      return sendEmpty(res, 204);
    }

    if (pathname.startsWith('/rest/v1/')) {
      const table = pathname.slice('/rest/v1/'.length).split('/')[0];
      return await handleRest(req, res, urlObj, table);
    }

    if (pathname.startsWith('/storage/v1/object/')) {
      return await handleStorage(req, res, pathname);
    }

    return sendJson(res, 404, { message: 'Not Found' });
  } catch (err) {
    return sendJson(res, 500, { message: err instanceof Error ? err.message : 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`MoneyEstate local Supabase mock listening on http://127.0.0.1:${PORT}`);
});
