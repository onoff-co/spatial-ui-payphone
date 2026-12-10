import { defineConfig } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { createDemoApi } from './server/demo-api.mjs'

function attachDemo(server) {
  const root = process.env.PAYPHONE_DEMO_DATA || join(server.config.root,'.payphone-local')
  mkdirSync(root,{recursive:true})
  const keyPath = join(root,'admin-access.txt')
  let adminKey = process.env.PAYPHONE_DEMO_ADMIN_KEY
  if (!adminKey) {
    try { writeFileSync(keyPath,randomBytes(16).toString('hex')+'\n',{ flag:'wx', mode:0o600 }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
    adminKey = readFileSync(keyPath,'utf8').trim()
  }
  const api = createDemoApi({file:join(root,'demo.sqlite'),adminKey})
  server.middlewares.use((req,res,next) => {
    let path
    try { path=decodeURIComponent((req.url ?? '').split('?')[0]).replaceAll('\\','/') }
    catch { res.statusCode=400; res.end(); return }
    if (/\/\.payphone-local(?:\/|$)/i.test(path)) { res.statusCode=404; res.end(); return }
    return api.handler(req,res,next)
  })
  server.httpServer?.once('close',api.close)
}

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/spatial-ui-payphone/' : '/',
  plugins:[{ name:'payphone-local-demo', configureServer:attachDemo, configurePreviewServer:attachDemo }],
  server:{ fs:{ deny:['.env', '.env.*','*.{crt,pem}','**/.git/**','**/.payphone-local/**','**/server/**'] } },
})


