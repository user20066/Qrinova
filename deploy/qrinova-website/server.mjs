import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const ASSETS_DIR = path.resolve(PUBLIC_DIR, 'assets');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const CANONICAL_HOST = 'qrinova.az';
const CANONICAL_ORIGIN = 'https://qrinova.az';

function parseSafeHttpsOrigin(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

const QR_APP_ORIGIN = parseSafeHttpsOrigin(process.env.QR_APP_URL);
const CONFIGURED_WEBSITE_ORIGIN = parseSafeHttpsOrigin(process.env.WEBSITE_URL || process.env.APP_URL);
const SAFE_PUBLIC_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

function resolveWebsiteOrigin(hostHeader) {
  if (CONFIGURED_WEBSITE_ORIGIN) return CONFIGURED_WEBSITE_ORIGIN;
  if (
    hostHeader &&
    SAFE_PUBLIC_HOST_RE.test(hostHeader) &&
    hostHeader !== 'localhost' &&
    !hostHeader.endsWith('.local') &&
    !hostHeader.endsWith('.internal')
  ) {
    return `https://${hostHeader}`;
  }
  return CANONICAL_ORIGIN;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function setCommonHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function sendFile(res, filePath, cacheControl) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    setCommonHeaders(res);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl,
    });
    res.end(data);
  });
}

function buildSafeMenuQuerySuffix(searchParams) {
  const qs = new URLSearchParams();
  const rawLang = (searchParams.get('lang') || '').trim().toLowerCase();
  if (rawLang === 'az' || rawLang === 'en' || rawLang === 'ru' || rawLang === 'ar') {
    qs.set('lang', rawLang);
  }
  const rawTable = (searchParams.get('table') || '').trim();
  if (rawTable && /^[a-zA-Z0-9 _.-]{1,32}$/.test(rawTable)) {
    qs.set('table', rawTable);
  }
  return qs.toString() ? `?${qs.toString()}` : '';
}

const SITE_AI_RATE_WINDOW_MS = 15 * 60 * 1000;
const SITE_AI_RATE_MAX = 36;
const siteAiRateMap = new Map();
let cachedAiClient = null;

function getStandaloneAiClient() {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

function checkStandaloneSiteAiRate(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = fwd || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (siteAiRateMap.get(ip) || []).filter((ts) => now - ts < SITE_AI_RATE_WINDOW_MS);
  if (recent.length >= SITE_AI_RATE_MAX) {
    siteAiRateMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  siteAiRateMap.set(ip, recent);
  return true;
}

function sendJson(res, status, payload) {
  setCommonHeaders(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function handleSiteAssistantPost(req, res) {
  if (!checkStandaloneSiteAiRate(req)) {
    sendJson(res, 429, { error: 'Çox sayda sorğu göndərildi. Bir neçə dəqiqə sonra yenidən cəhd edin.' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, err?.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: 'Yanlış sorğu formatı.' });
    return;
  }
  const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    sendJson(res, 400, { error: 'Zəhmət olmasa sualınızı yazın.' });
    return;
  }
  const cleanMessage = rawMessage.slice(0, 400);
  const rawLang = typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'az';
  const lang = rawLang === 'ru' || rawLang === 'en' ? rawLang : 'az';

  const cleanHistory = [];
  if (Array.isArray(body?.history)) {
    for (const turn of body.history.slice(-6)) {
      if (!turn || typeof turn !== 'object') continue;
      if ((turn.role === 'user' || turn.role === 'assistant') && typeof turn.text === 'string' && turn.text.trim()) {
        cleanHistory.push({ role: turn.role, text: turn.text.trim().slice(0, 320) });
      }
    }
  }

  const ai = getStandaloneAiClient();
  if (!ai) {
    sendJson(res, 503, {
      error:
        lang === 'en'
          ? 'Qrinova AI is temporarily offline. Reach us directly on WhatsApp (+994 50 377 99 23).'
          : lang === 'ru'
            ? 'Qrinova AI временно недоступен. Напишите нам напрямую в WhatsApp (+994 50 377 99 23).'
            : 'Qrinova AI müvəqqəti aktiv deyil. Birbaşa WhatsApp-la (+994 50 377 99 23) əlaqə saxlaya bilərsiniz.',
    });
    return;
  }

  const langDirective =
    lang === 'en'
      ? 'Reply naturally and warmly in English.'
      : lang === 'ru'
        ? 'Отвечай дружелюбно, кратко и естественно на русском языке.'
        : 'Azərbaycan dilində səmimi, peşəkar, qısa və aydın cavab ver.';

  const systemInstruction = [
    'You are Qrinova AI, the friendly luxury black-and-gold 3D companion on the Qrinova (qrinova.az) presentation website.',
    langDirective,
    'Answer ONLY using these verified Qrinova facts — never invent prices, discounts, or unsupported integrations:',
    '- Services:',
    '  1. 4-Language Digital QR Menu (AZ / RU / EN / AR with full Arabic RTL layout, Chef’s Pick / Popular / New highlights, +10% service charge display, multi-size portions, clean URL qrinova.az/menu/your-venue).',
    '  2. Print-Ready Table QR Cards (PNG, vector SVG, A6 print format styled with venue brand colors & logo).',
    '  3. Menu Stories (Instagram-style circles) & optional Campaign Pop-up modal.',
    '  4. Smart Guest Ratings: 4–5★ guests route directly to Google Maps to grow public rating; 1–3★ feedback goes privately to the restaurant Admin Panel.',
    '  5. Design Studio (4 hospitality templates, automatic logo palette extraction) & Excel/PDF menu import in under 5 minutes.',
    '  6. Simple Menu Analytics (daily views, 7-day trend, top categories & dishes, rating average) + dedicated restaurant Admin Panel.',
    '  7. Qrinova 3D AI Ordering & Venue Assistant inside the QR Menu (grounded in the venue’s live menu, prices, ingredients, Wi-Fi password, 7-day working hours, service charge + Waiter Order List).',
    '  8. 1-Tap Guest Wi-Fi in the QR Menu (network name + 1-tap password copy, editable anytime in Admin).',
    '  9. Live 7-Day Working Hours (Monday–Sunday per-day hours + live Open/Closed status in Baku GMT+4 time, supports overnight shifts past midnight).',
    '- Packages (20% savings on annual billing = 2 months free; SSL & initial setup included):',
    '  * Starter (Başlanğıc): 29 AZN/month (23 AZN/month billed annually) — 1 venue, 4 languages incl. AR RTL, 1-tap Wi-Fi & 7-day live hours, up to 100 items, PNG/SVG/A6 QR cards, Admin Panel.',
    '  * Pro (Most Popular): 59 AZN/month (47 AZN/month billed annually) — Everything in Starter + Qrinova 3D AI Assistant, unlimited items, Stories & Pop-up, Smart Ratings (4–5★ Google Maps / 1–3★ Admin), Analytics, 4 templates, Excel/PDF import, priority setup.',
    '  * Premium Multi-Branch (Premium Şəbəkə): 119 AZN/month (95 AZN/month billed annually) — Up to 3 branches centrally managed, all Pro features unlimited, custom domain support, 4-language consulting, dedicated manager & 24/7 support.',
    '- Onboarding & Contact: Free live demo and fast onboarding via WhatsApp +994 50 377 99 23 (https://wa.me/994503779923), Instagram @qrinova.az, TikTok @qrinova.az.',
    '- Rules:',
    '  * Keep replies concise (2–4 short sentences max), friendly, helpful, and focused on restaurant/cafe/lounge owners.',
    '  * Pick the most relevant recommendedSection from: "none", "#xidmetler", "#demo", "#paketler", "#elaqe".',
    '  * Provide 2–3 short followUpSuggestions in the same language.',
    '  * Optionally set whatsappPrefillText to a short ready-to-send inquiry message when the visitor shows interest in pricing, demo, or setup.',
  ].join('\n');

  const historyBlock = cleanHistory.length
    ? cleanHistory.map((h) => `${h.role === 'user' ? 'Visitor' : 'Qrinova'}: ${h.text}`).join('\n')
    : 'No prior messages.';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `=== HISTORY ===\n${historyBlock}\n\n=== VISITOR ===\n${cleanMessage}`,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            recommendedSection: {
              type: 'string',
              enum: ['none', '#xidmetler', '#demo', '#paketler', '#elaqe'],
            },
            followUpSuggestions: { type: 'array', items: { type: 'string' } },
            whatsappPrefillText: { type: 'string' },
          },
          required: ['reply', 'recommendedSection', 'followUpSuggestions'],
        },
      },
    });
    const parsed = JSON.parse(String(interaction.output_text || '{}').trim());
    const reply = typeof parsed.reply === 'string' ? parsed.reply.trim().slice(0, 1200) : '';
    if (!reply) {
      sendJson(res, 502, { error: 'Qrinova AI cavab hazırlaya bilmədi.' });
      return;
    }
    const allowed = new Set(['none', '#xidmetler', '#demo', '#paketler', '#elaqe']);
    sendJson(res, 200, {
      reply,
      recommendedSection: allowed.has(parsed.recommendedSection) ? parsed.recommendedSection : 'none',
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.filter((s) => typeof s === 'string' && s.trim()).slice(0, 3)
        : [],
      whatsappPrefillText:
        typeof parsed.whatsappPrefillText === 'string' ? parsed.whatsappPrefillText.trim().slice(0, 260) : '',
    });
  } catch (err) {
    const msg = String(err?.message || err).toLowerCase();
    if (msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota')) {
      sendJson(res, 429, { error: 'Qrinova AI kvotası hazırda dolub. Bir qədər sonra yenidən cəhd edin.' });
      return;
    }
    if (msg.includes('403') || msg.includes('api_key_invalid') || msg.includes('permission_denied')) {
      sendJson(res, 403, { error: 'Gemini API açarı aktiv deyil.' });
      return;
    }
    sendJson(res, 502, { error: 'Qrinova AI ilə əlaqə zamanı xəta baş verdi.' });
  }
}

const server = http.createServer((req, res) => {
  if (!req.url) {
    setCommonHeaders(res);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const hostHeader = String(req.headers.host || '').split(':')[0].toLowerCase();
  const parsedUrl = new URL(req.url, `http://${hostHeader || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'POST' && pathname === '/api/site-assistant') {
    void handleSiteAssistantPost(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    setCommonHeaders(res);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  const websiteOrigin = resolveWebsiteOrigin(hostHeader);

  if (hostHeader === `www.${CANONICAL_HOST}`) {
    const safePath = pathname.startsWith('/') && !pathname.startsWith('//') ? pathname + parsedUrl.search : '/';
    res.writeHead(301, { Location: `${CANONICAL_ORIGIN}${safePath}` });
    res.end();
    return;
  }

  if (pathname === '/health' || pathname === '/api/health') {
    setCommonHeaders(res);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, mode: 'website' }));
    return;
  }

  if (pathname === '/robots.txt') {
    setCommonHeaders(res);
    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /login',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        `Sitemap: ${websiteOrigin}/sitemap.xml`,
        '',
      ].join('\n'),
    );
    return;
  }

  if (pathname === '/sitemap.xml') {
    setCommonHeaders(res);
    res.writeHead(200, {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    });
    res.end(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${websiteOrigin}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
        `  <url><loc>${websiteOrigin}/reklam</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
        '</urlset>',
        '',
      ].join('\n'),
    );
    return;
  }

  // Strictly block login, admin, and API paths on the standalone presentation website
  if (
    pathname === '/login' ||
    pathname.startsWith('/login/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/api/')
  ) {
    setCommonHeaders(res);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  // Optional validated redirect for /menu/:slug -> QR App origin
  const menuMatch = /^\/menu\/([a-z0-9-]+)\/?$/i.exec(pathname);
  if (menuMatch) {
    const cleanSlug = menuMatch[1].toLowerCase();
    if (QR_APP_ORIGIN && /^[a-z0-9-]+$/.test(cleanSlug)) {
      const suffix = buildSafeMenuQuerySuffix(parsedUrl.searchParams);
      res.writeHead(302, {
        Location: `${QR_APP_ORIGIN}/menu/${encodeURIComponent(cleanSlug)}${suffix}`,
      });
      res.end();
      return;
    }
    setCommonHeaders(res);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  // Confined website assets (/assets/:filename or /site/assets/:filename)
  if (pathname.startsWith('/assets/') || pathname.startsWith('/site/assets/')) {
    const rawSegment = pathname.startsWith('/site/assets/')
      ? pathname.slice('/site/assets/'.length)
      : pathname.slice('/assets/'.length);
    let decoded = '';
    try {
      decoded = decodeURIComponent(rawSegment);
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    if (
      !decoded ||
      decoded.includes('..') ||
      decoded.includes('/') ||
      decoded.includes('\\') ||
      !/^[a-zA-Z0-9._-]+$/.test(decoded)
    ) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const resolved = path.resolve(ASSETS_DIR, decoded);
    if (!resolved.startsWith(ASSETS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    sendFile(res, resolved, 'public, max-age=86400');
    return;
  }

  if (
    pathname === '/reklam' ||
    pathname === '/reklam/' ||
    pathname === '/promo' ||
    pathname === '/promo/' ||
    pathname === '/trailer' ||
    pathname === '/trailer/'
  ) {
    sendFile(res, path.join(PUBLIC_DIR, 'reklam.html'), 'no-cache');
    return;
  }

  if (pathname === '/' || pathname === '/index.html') {
    const rawMenu = (parsedUrl.searchParams.get('menu') || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    if (QR_APP_ORIGIN && rawMenu && /^[a-z0-9-]+$/.test(rawMenu)) {
      const suffix = buildSafeMenuQuerySuffix(parsedUrl.searchParams);
      res.writeHead(302, {
        Location: `${QR_APP_ORIGIN}/menu/${encodeURIComponent(rawMenu)}${suffix}`,
      });
      res.end();
      return;
    }
    sendFile(res, path.join(PUBLIC_DIR, 'index.html'), 'no-cache');
    return;
  }

  setCommonHeaders(res);
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`Qrinova standalone website listening on http://${HOST}:${PORT}`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
