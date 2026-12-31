const ORIGENS_PADRAO = [
  'https://fiado-inteligente.vercel.app',
  'http://localhost:5173',
  'http://localhost:8080',
]

function origensPermitidas() {
  const appUrl = (Deno.env.get('APP_URL') || '').replace(/\/$/, '')
  return new Set([appUrl, ...ORIGENS_PADRAO].filter(Boolean))
}

export function cabecalhosCors(req: Request) {
  const origem = req.headers.get('Origin') || ''
  const permitidas = origensPermitidas()
  const liberada = permitidas.has(origem) ? origem : 'https://fiado-inteligente.vercel.app'

  return {
    'Access-Control-Allow-Origin': liberada,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-signature, x-request-id',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    Vary: 'Origin',
  }
}

export function respostaCors(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cabecalhosCors(req), 'Content-Type': 'application/json' },
  })
}

export function respostaOptions(req: Request) {
  return new Response('ok', { headers: cabecalhosCors(req) })
}
