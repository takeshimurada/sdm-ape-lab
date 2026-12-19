const mediaTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  let key;
  try {
    key = decodeURIComponent(new URL(request.url).pathname.slice('/api/media/'.length));
  } catch {
    return new Response(null, { status: 400 });
  }

  if (!/^\d+-[^/\\]+$/.test(key)) {
    return new Response(null, { status: 404 });
  }

  const bucket = env.UPLOADS_R2;
  if (!bucket) {
    return new Response(null, { status: 503 });
  }

  let object;
  try {
    object = request.method === 'HEAD'
      ? await bucket.head(key)
      : await bucket.get(key, { range: request.headers });
  } catch (error) {
    if (error.message.endsWith('(10039)')) {
      const metadata = await bucket.head(key);
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${metadata?.size ?? 0}` },
      });
    }
    return new Response(null, { status: 502 });
  }

  if (!object) {
    return new Response(null, { status: 404 });
  }

  const contentType = object.httpMetadata?.contentType;
  if (!mediaTypes.has(contentType)) {
    return new Response(null, { status: 415 });
  }

  const headers = new Headers({
    'Content-Type': contentType,
    'Content-Length': String(object.size),
    'Cache-Control': 'public, max-age=300',
    'Accept-Ranges': 'bytes',
    'ETag': object.httpEtag,
    'X-Content-Type-Options': 'nosniff',
  });

  const range = object.range;
  const requestedRange = request.method === 'GET'
    ? /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '')
    : null;
  const validRange = requestedRange && (requestedRange[1] || requestedRange[2])
    && (!requestedRange[1] || !requestedRange[2] || Number(requestedRange[1]) <= Number(requestedRange[2]));
  if (validRange) {
    const [, start, end] = requestedRange;
    if (object.size === 0 || (start && Number(start) >= object.size) || (!start && Number(end) === 0)) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${object.size}` },
      });
    }
  }

  const partial = range && Boolean(validRange);
  if (partial) {
    headers.set('Content-Range', `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
    headers.set('Content-Length', String(range.length));
  }

  return new Response(request.method === 'HEAD' ? null : object.body, {
    status: partial ? 206 : 200,
    headers,
  });
}
