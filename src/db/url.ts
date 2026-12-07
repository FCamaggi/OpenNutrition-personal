// Docker Compose builds DATABASE_URL from POSTGRES_PASSWORD as it is. A generated password with
// '#', '@', '/', '?' or '%' then breaks the URL (a '#' starts a fragment and cuts the rest off), and
// the server could not connect (Discord, Dec 2026). The password is everything between the first ':'
// after the user and the LAST '@' before the host, so it can be percent-encoded safely here.
//
// Hosted providers (Neon) add libpq-only options such as channel_binding=require to the string they
// hand out. postgres.js sends every query option it does not know to the server as a run-time
// parameter, and the server then refuses the connection ("unrecognized configuration parameter"),
// so those are dropped here. TLS still comes from sslmode.
const LIBPQ_ONLY = ['channel_binding', 'gssencmode', 'sslcompression']

function dropLibpqOnly(query: string): string {
  if (!query) return query
  const kept = query
    .slice(1)
    .split('&')
    .filter((kv) => kv && !LIBPQ_ONLY.includes(decodeURIComponent(kv.split('=')[0])))
  return kept.length ? `?${kept.join('&')}` : ''
}

export function safeDatabaseUrl(url: string): string {
  const m = /^(postgres(?:ql)?:\/\/)([^:/@]+):(.*)@([^@/?#]+(?::\d+)?)(\/[^?#]*)?(\?.*)?$/s.exec(url)
  if (!m) return url
  const [, scheme, user, pass, host, path = '', query = ''] = m
  let raw = pass
  try {
    // an already encoded password stays as it is
    raw = decodeURIComponent(pass)
  } catch {}
  return `${scheme}${user}:${encodeURIComponent(raw)}@${host}${path}${dropLibpqOnly(query)}`
}
