import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_BACKEND = process.env.BACKEND_API_URL || 'https://civarimda.com.tr/api';

/**
 * SSRF saldırılarını önlemek için proxy'nin yönlendirebileceği izinli backend kökenleri.
 */
const ALLOWED_ORIGINS = new Set<string>([
  'https://civarimda.onrender.com',
  'https://civarimda.com.tr',
  'https://www.civarimda.com.tr',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

if (process.env.BACKEND_API_URL) {
  try {
    ALLOWED_ORIGINS.add(new URL(process.env.BACKEND_API_URL).origin);
  } catch {
    // Geçersiz ortam değişkeni yoksayılır
  }
}

function resolveAllowedTargetBase(rawHeader: string | null): string | null {
  if (!rawHeader || rawHeader.includes('civarimda-api') || rawHeader.includes('civarimda.onrender.com')) {
    return DEFAULT_BACKEND;
  }
  try {
    const parsed = new URL(rawHeader);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !ALLOWED_ORIGINS.has(parsed.origin)) {
      return null;
    }
    const cleanPath = parsed.pathname.endsWith('/') ? parsed.pathname.slice(0, -1) : parsed.pathname;
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

async function handleProxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    const segments = (path || []).filter(Boolean);
    if (segments.some((seg) => seg === '..' || seg === '.')) {
      return NextResponse.json({ message: 'Geçersiz istek yolu.' }, { status: 400 });
    }
    const subPath = segments.join('/');

    const targetBase = resolveAllowedTargetBase(req.headers.get('x-target-url'));
    if (!targetBase) {
      return NextResponse.json({ message: 'İzin verilmeyen hedef API adresi.' }, { status: 403 });
    }
    const cleanTargetBase = targetBase.endsWith('/') ? targetBase.slice(0, -1) : targetBase;

    const search = req.nextUrl.search;
    const targetUrl = `${cleanTargetBase}/${subPath}${search}`;

    const upstreamHeaders: Record<string, string> = {
      'Content-Type': req.headers.get('content-type') || 'application/json',
      Accept: 'application/json',
    };

    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      upstreamHeaders['Authorization'] = authHeader;
    }

    const clientIp =
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (clientIp) {
      upstreamHeaders['X-Forwarded-For'] = clientIp;
    }

    let body: ArrayBuffer | undefined = undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      try {
        // Binary/multipart yüklemeleri (.zip, .hbc, .bundle, görsel) bozmamak için ArrayBuffer kullan
        const rawBuf = await req.arrayBuffer();
        if (rawBuf.byteLength > 0) {
          body = rawBuf;
        }
      } catch {
        // Gövde yoksa undefined olarak devam et
      }
    }

    const upstreamResponse = await fetch(targetUrl, {
      method: req.method,
      headers: upstreamHeaders,
      body,
      cache: 'no-store',
    });

    const responseData = await upstreamResponse.text();
    const rawContentType = upstreamResponse.headers.get('content-type') || 'application/json';
    const safeContentType = rawContentType.includes('application/json')
      ? rawContentType
      : 'text/plain; charset=utf-8';

    return new NextResponse(responseData, {
      status: upstreamResponse.status,
      headers: {
        'Content-Type': safeContentType,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error: unknown) {
    console.error('API Proxy Error:', error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { message: 'Proxy sunucu hatası: Hedef API sunucusuna erişilemedi.' },
      { status: 502 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
export const PATCH = handleProxy;
