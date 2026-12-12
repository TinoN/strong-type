export const headers = {
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}

export default {
  fetch(request: Request): Response {
    if (new URL(request.url).pathname !== '/api/status') {
      return Response.json({ error: 'Not found' }, { status: 404, headers })
    }
    if (request.method !== 'GET') {
      return Response.json({ error: 'Method not allowed' }, {
        status: 405, headers: { ...headers, Allow: 'GET' },
      })
    }
    return Response.json({ version: 1, ranking: false }, { headers })
  },
}
