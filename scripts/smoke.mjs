// Needs a running server: npm run build && npm start, then npm run smoke
const BASE = process.env.SMOKE_BASE || 'http://localhost:4173'
const proxy = (url) => `${BASE}/__proxy?url=${encodeURIComponent(url)}`

let failed = 0

function check(name, cond, detail = '') {
  if (cond) {
    console.log(`  ok    ${name}`)
  } else {
    failed++
    console.log(`  FAIL  ${name}${detail ? ` (${detail})` : ''}`)
  }
}

async function main() {
  console.log(BASE)

  {
    const res = await fetch(`${BASE}/`)
    const html = await res.text()
    check('index.html', res.status === 200 && html.includes('id="root"'))
    check('bundle linked', /\/assets\/index-.*\.js/.test(html))
  }

  {
    const res = await fetch(proxy('https://jsonplaceholder.typicode.com/users/1'))
    const data = await res.json()
    check('GET through proxy', res.status === 200 && data?.id === 1, `status ${res.status}`)
  }

  {
    const res = await fetch(proxy('https://httpbin.org/anything'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer abc',
        Cookie: 'session=leak',
      },
      body: JSON.stringify({ a: 1 }),
    })
    const data = await res.json()
    check('POST body forwarded', data?.json?.a === 1, `status ${res.status}`)
    check('Authorization forwarded', data?.headers?.Authorization === 'Bearer abc')
    check('Cookie stripped', !data?.headers?.Cookie)
  }

  {
    const res = await fetch(`${BASE}/__proxy`)
    check('missing url is 400', res.status === 400 && res.headers.get('x-proxy-error') === '1')
  }

  if (process.env.PROXY_ALLOW_PRIVATE !== '1') {
    const res = await fetch(proxy('http://127.0.0.1:4173/'))
    check('loopback blocked', res.status === 403, `status ${res.status}`)
  }

  console.log(failed ? `\n${failed} failed` : '\nall passed')
  process.exit(failed ? 1 : 0)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
