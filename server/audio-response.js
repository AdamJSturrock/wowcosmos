export function audioResponse(bytes, rangeHeader, assetHeaders) {
  const headers = new Headers(assetHeaders);
  headers.set('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader ?? '');
  if (!range || (!range[1] && !range[2])) {
    headers.set('Content-Length', bytes.length);
    return new Response(bytes, { headers });
  }

  const start = range[1] ? Number(range[1]) : Math.max(0, bytes.length - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
  if (start > end) {
    headers.set('Content-Range', `bytes */${bytes.length}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }

  const chunk = bytes.subarray(start, end + 1);
  headers.set('Content-Range', `bytes ${start}-${end}/${bytes.length}`);
  headers.set('Content-Length', chunk.length);
  return new Response(chunk, { status: 206, headers });
}
