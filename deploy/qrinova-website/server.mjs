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
const CANONICAL_HOST = 'qrinova.com';
const CANONICAL_ORIGIN = 'https://qrinova.com';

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
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, err?.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400, { error: 'Yanlış sorğu formatı.' });
    return;
  }

  const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
  const rawLang = typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : 'az';
  const uiLang =
    rawLang === 'ru' || rawLang === 'en' || rawLang === 'tr' || rawLang === 'ar' ? rawLang : 'az';

  const detectHintLang = (text, fallback) => {
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    if (/[а-яА-ЯёЁ]/.test(text)) return 'ru';
    if (/[əƏ]/.test(text)) return 'az';
    return fallback;
  };
  const errLang = detectHintLang(rawMessage, uiLang);
  const localizedErr = (code) => {
    const table = {
      az: {
        rate: 'Çox sayda sorğu göndərildi. Zəhmət olmasa bir neçə dəqiqə sonra yenidən cəhd edin.',
        empty: 'Zəhmət olmasa sualınızı yazın.',
        offline: 'Qrinova AI müvəqqəti aktiv deyil. Birbaşa WhatsApp-la (+994 50 377 99 23) əlaqə saxlaya bilərsiniz.',
        quota: 'Qrinova AI kvotası hazırda dolub. Bir qədər sonra yenidən cəhd edin və ya WhatsApp-a yazın.',
        key: 'Gemini API açarı aktiv deyil. Server tənzimləmələrini yoxlayın.',
        fail: 'Qrinova AI ilə əlaqə zamanı xəta baş verdi. Yenidən cəhd edin.',
      },
      ru: {
        rate: 'Слишком много запросов. Пожалуйста, повторите попытку через пару минут.',
        empty: 'Пожалуйста, напишите ваш вопрос.',
        offline: 'Qrinova AI временно недоступен. Напишите нам напрямую в WhatsApp (+994 50 377 99 23).',
        quota: 'Квота Qrinova AI временно исчерпана. Попробуйте позже или напишите в WhatsApp.',
        key: 'Ключ Gemini API не активен. Проверьте настройки сервера.',
        fail: 'Произошла ошибка связи с Qrinova AI. Попробуйте ещё раз.',
      },
      en: {
        rate: 'Too many requests. Please try again in a few minutes.',
        empty: 'Please enter your question.',
        offline: 'Qrinova AI is temporarily offline. Reach us directly on WhatsApp (+994 50 377 99 23).',
        quota: 'Qrinova AI quota is currently reached. Please try again shortly or message us on WhatsApp.',
        key: 'Gemini API key is not active. Please check server settings.',
        fail: 'Could not reach Qrinova AI right now. Please try again.',
      },
      tr: {
        rate: 'Çok fazla istek gönderildi. Lütfen birkaç dakika sonra tekrar deneyin.',
        empty: 'Lütfen sorunuzu yazın.',
        offline: 'Qrinova AI geçici olarak çevrimdışı. Doğrudan WhatsApp (+994 50 377 99 23) üzerinden ulaşabilirsiniz.',
        quota: 'Qrinova AI kotası şu an dolu. Kısa süre sonra tekrar deneyin veya WhatsApp’tan yazın.',
        key: 'Gemini API anahtarı aktif değil. Sunucu ayarlarını kontrol edin.',
        fail: 'Qrinova AI ile bağlantı kurulurken hata oluştu. Lütfen tekrar deneyin.',
      },
      ar: {
        rate: 'تم إرسال عدد كبير من الطلبات. يرجى المحاولة مرة أخرى بعد بضع دقائق.',
        empty: 'يرجى كتابة سؤالك.',
        offline: 'مساعد Qrinova AI غير متاح مؤقتاً. يمكنك التواصل معنا مباشرة عبر واتساب (+994 50 377 99 23).',
        quota: 'تم الوصول إلى الحد المؤقت لخدمة Qrinova AI. حاول مجدداً قريباً أو تواصل معنا عبر واتساب.',
        key: 'مفتاح Gemini API غير مفعل. يرجى التحقق من إعدادات الخادم.',
        fail: 'حدث خطأ أثناء الاتصال بـ Qrinova AI. يرجى المحاولة مجدداً.',
      },
    };
    return table[errLang][code];
  };

  if (!checkStandaloneSiteAiRate(req)) {
    sendJson(res, 429, { error: localizedErr('rate') });
    return;
  }
  if (!rawMessage) {
    sendJson(res, 400, { error: localizedErr('empty') });
    return;
  }
  const cleanMessage = rawMessage.slice(0, 600);

  const cleanHistory = [];
  if (Array.isArray(body?.history)) {
    for (const turn of body.history.slice(-10)) {
      if (!turn || typeof turn !== 'object') continue;
      if ((turn.role === 'user' || turn.role === 'assistant') && typeof turn.text === 'string' && turn.text.trim()) {
        cleanHistory.push({ role: turn.role, text: turn.text.trim().slice(0, 450) });
      }
    }
  }

  const ai = getStandaloneAiClient();
  if (!ai) {
    sendJson(res, 503, { error: localizedErr('offline') });
    return;
  }

  const systemInstruction = [
    'You are Qrinova AI — the warm, professional, concise sales consultant and 3D digital companion on the official Qrinova website (qrinova.com).',
    'LANGUAGE RULE (CRITICAL):',
    `- Automatically detect the language of the visitor's LATEST message and write your entire reply, followUpSuggestions, and whatsappPrefillText in THAT exact language.`,
    '- Supported languages: Azerbaijani (az), Russian (ru), English (en), Turkish (tr), and Arabic (ar).',
    `- If ambiguous, fall back to the active site language: "${uiLang}". Set replyLang to the exact language code used ("az", "ru", "en", "tr", or "ar").`,
    'TONE: Friendly, confident, concise sales consultant (2–4 short sentences max) for restaurant, cafe, lounge, and hotel owners. Never invent prices or features.',
    'VERIFIED QRINOVA FACTS (qrinova.com):',
    '- Domain & Platform: qrinova.com (qrinova.com/menu/restoran-adi, Admin Panel qrinova.com/login). Zero app download, 0% order commission, no hidden fees, SSL & initial setup included, instant 10-second updates from phone without reprinting QR codes. Serves Baku and all of Azerbaijan, daily support 09:00–22:00.',
    '- About & Team (#haqqimizda): Built for restaurants, cafes, lounges & hotels. Founders: Aliyev Anar (Founder & Developer — architecture & development) and Co-Founder & Sales (partnerships, live demos & onboarding).',
    '- 9 Services (#xidmetler): (1) 4-Language QR Menu (AZ/RU/EN/AR with Arabic RTL, Chef’s Pick/Popular/New, +10% service charge, multi-size portions); (2) Print-Ready QR Cards (PNG, SVG, A6 with brand colors & logo); (3) Menu Stories & Campaign Pop-up; (4) Smart Guest Ratings (4–5★ -> Google Maps, 1–3★ -> private Admin Panel); (5) Design Studio (4 templates, auto logo color extraction) & <5-min Excel/PDF import; (6) Menu Analytics & Mobile Admin Panel; (7) In-Menu Qrinova 3D AI Ordering Assistant + large-font Waiter Order List; (8) 1-Tap Guest Wi-Fi copy; (9) Live 7-Day Working Hours (Baku GMT+4, overnight shifts supported).',
    '- Seasonal Themes: 6 automatic holiday menu decorations (New Year snow-dusted pine garlands & golden lights, Novruz, Valentine, Spring/Sakura, Autumn, Halloween) + 3D AI holiday hats; all 6 frames also cycle automatically every 3 seconds in the Live Demo (#demo).',
    '- Live Demo (#demo): Interactive phone preview ("Sahil Lounge", Neftçilər pr. 14) with 3 templates (Editorial Tünd, Bistro İşıqlı, Kafe Qəhvə), 6 auto-cycling holiday frames, 4 languages incl. AR RTL, Wi-Fi, 7-day hours, Stories, single-button Smart Ratings (4–5★ copies review & opens Google Maps, 1–3★ -> Admin Stats & Reviews), and in-menu AI.',
    '- Pricing (#paketler) — ALL Qrinova features (AI assistant, 4 languages incl. AR RTL, 6 holiday designs, Smart Google Maps ratings, Wi-Fi, 7-day hours, Stories & Pop-up, unlimited items, QR cards, Admin Panel & Statistics, SSL & setup, 0% commission) are 100% included in every plan: 1 Month = 25 AZN; 3 Months = regular 75 AZN, discounted to 65 AZN (save 10 AZN, ~21.67 AZN/mo); Annual (12 Months — Best Value) = regular 300 AZN, discounted to 250 AZN (save 50 AZN / 2 months free, ~20.83 AZN/mo + priority support & complimentary Excel/PDF import).',
    '- Contact (#elaqe): WhatsApp & call +994 50 377 99 23 (https://wa.me/994503779923), Instagram @qrinova.az, TikTok @qrinova.az, plus on-page demo request form.',
    '- Routing: Always pick the best recommendedSection ("none", "#haqqimizda", "#xidmetler", "#demo", "#paketler", "#elaqe") and provide a ready-to-send whatsappPrefillText (in the reply language) whenever the visitor asks about pricing, services, demo, onboarding, or contact, plus 2–3 short followUpSuggestions.',
  ].join('\n');

  const historyBlock = cleanHistory.length
    ? cleanHistory.map((h) => `${h.role === 'user' ? 'Visitor' : 'Qrinova'}: ${h.text}`).join('\n')
    : 'No prior messages.';

  const callInteraction = () =>
    ai.interactions.create({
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
            replyLang: { type: 'string', enum: ['az', 'ru', 'en', 'tr', 'ar'] },
            recommendedSection: {
              type: 'string',
              enum: ['none', '#haqqimizda', '#xidmetler', '#demo', '#paketler', '#elaqe'],
            },
            followUpSuggestions: { type: 'array', items: { type: 'string' } },
            whatsappPrefillText: { type: 'string' },
          },
          required: ['reply', 'replyLang', 'recommendedSection', 'followUpSuggestions'],
        },
      },
    });

  try {
    let interaction;
    try {
      interaction = await callInteraction();
    } catch (firstErr) {
      const m = String(firstErr?.message || firstErr).toLowerCase();
      const transient =
        !m.includes('429') &&
        !m.includes('quota') &&
        !m.includes('resource_exhausted') &&
        !m.includes('403') &&
        !m.includes('api_key_invalid') &&
        !m.includes('permission_denied') &&
        !m.includes('400');
      if (!transient) throw firstErr;
      await new Promise((r) => setTimeout(r, 650));
      interaction = await callInteraction();
    }

    const parsed = JSON.parse(String(interaction.output_text || '{}').trim());
    const reply = typeof parsed.reply === 'string' ? parsed.reply.trim().slice(0, 1400) : '';
    if (!reply) {
      sendJson(res, 502, { error: localizedErr('fail') });
      return;
    }
    const allowedLangs = new Set(['az', 'ru', 'en', 'tr', 'ar']);
    const replyLang =
      typeof parsed.replyLang === 'string' && allowedLangs.has(parsed.replyLang)
        ? parsed.replyLang
        : detectHintLang(reply, errLang);
    const allowed = new Set(['none', '#haqqimizda', '#xidmetler', '#demo', '#paketler', '#elaqe']);
    sendJson(res, 200, {
      reply,
      replyLang,
      recommendedSection: allowed.has(parsed.recommendedSection) ? parsed.recommendedSection : 'none',
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.filter((s) => typeof s === 'string' && s.trim()).slice(0, 3)
        : [],
      whatsappPrefillText:
        typeof parsed.whatsappPrefillText === 'string' ? parsed.whatsappPrefillText.trim().slice(0, 280) : '',
    });
  } catch (err) {
    const msg = String(err?.message || err).toLowerCase();
    if (msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota')) {
      sendJson(res, 429, { error: localizedErr('quota') });
      return;
    }
    if (msg.includes('403') || msg.includes('api_key_invalid') || msg.includes('permission_denied')) {
      sendJson(res, 403, { error: localizedErr('key') });
      return;
    }
    sendJson(res, 502, { error: localizedErr('fail') });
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
