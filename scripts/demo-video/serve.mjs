import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' }
/** This Mac's own fonts, standing in for the app's web fonts (record-film.mjs, `--offline`). */
const STAND_IN_FONTS = { sans: '/System/Library/Fonts/SFNS.ttf', serif: '/System/Library/Fonts/NewYork.ttf', mono: '/System/Library/Fonts/SFNSMono.ttf' }

/**
 * Serves the production build in `dist` on this Mac, as the app is served in production: any unknown
 * path is the app. `folders` are served beside it, each under its own first part of the address.
 */
export async function serveBuild(dist, folders = {}) {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const font = /^\/__fonts\/(\w+)\.ttf$/.exec(pathname)?.[1]
    if (font && STAND_IN_FONTS[font] && fs.existsSync(STAND_IN_FONTS[font])) {
      res.writeHead(200, { 'Content-Type': 'font/ttf' })
      fs.createReadStream(STAND_IN_FONTS[font]).pipe(res)
      return
    }
    const [, first, ...rest] = pathname.split('/')
    const root = folders[first] ?? dist
    const wanted = path.join(root, folders[first] ? rest.join('/') : pathname)
    const file = wanted.startsWith(root) && fs.existsSync(wanted) && fs.statSync(wanted).isFile() ? wanted : path.join(dist, 'index.html')
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }
}
