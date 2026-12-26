import { isArchiveAdmin, selectArchive, validArchive } from '../../archive-access.js';
// /api/archive 엔드포인트

const legacyR2Origin = 'https://pub-01582ca186e5491191db855c51b663c1.r2.dev';

function resolveMediaUrl(media, env) {
  if (!env.UPLOADS_R2 || !['image', 'video'].includes(media.type)) {
    return media;
  }

  try {
    const url = new URL(media.url);
    if (url.origin === legacyR2Origin) {
      const key = decodeURIComponent(url.pathname.slice(1));
      if (/^\d+-[^/\\]+$/.test(key)) {
        return { ...media, url: `/api/media/${encodeURIComponent(key)}` };
      }
    }
  } catch {
    return media;
  }

  return media;
}

function resolveArchiveMedia(data, env) {
  return data.map(item => ({
    ...resolveMediaUrl(item, env),
    ...(Array.isArray(item.media) && {
      media: item.media.map(media => resolveMediaUrl(media, env)),
    }),
  }));
}

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };

function authorized({ request, env }) {
  return isArchiveAdmin(request.headers.get('Authorization'), env.ADMIN_PASSWORD);
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const admin = authorized(context);
  if (request.headers.has('Authorization') && !admin) {
    return Response.json({ error: '관리자 인증이 필요합니다.' }, { status: 401, headers });
  }

  try {
    let data = await env.ARCHIVE_KV?.get('archive', { type: 'json' });
    if (data == null) {
      const response = await env.ASSETS.fetch(new URL('/archive-data.json', request.url));
      if (!response.ok) throw new Error('Archive data unavailable');
      data = await response.json();
    }

    const items = selectArchive(data, admin);
    return Response.json(resolveArchiveMedia(items, env), { headers });
  } catch {
    return Response.json({ error: '목록을 불러오지 못했습니다.' }, { status: 503, headers });
  }
}

export async function onRequestPost(context) {
  if (!authorized(context)) {
    return Response.json({ error: '관리자 인증이 필요합니다.' }, { status: 401, headers });
  }
  const kv = context.env.ARCHIVE_KV;
  if (!kv) {
    return Response.json({ error: '이 환경에서는 저장할 수 없습니다.' }, { status: 503, headers });
  }

  const data = await context.request.json().catch(() => null);
  if (!validArchive(data)) {
    return Response.json({ error: '게시물 형식을 확인해 주세요.' }, { status: 400, headers });
  }

  try {
    await kv.put('archive', JSON.stringify(data));
    return Response.json({ success: true }, { headers });
  } catch {
    return Response.json({ error: '저장에 실패했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 503, headers });
  }
}
