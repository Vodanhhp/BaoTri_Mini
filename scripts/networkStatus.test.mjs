import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8')
const css = await readFile(new URL('../src/style.css', import.meta.url), 'utf8')

test('shows a persistent offline notice and a temporary restored notice', () => {
  assert.match(app, /window\.addEventListener\('offline',handleOffline\)/)
  assert.match(app, /window\.addEventListener\('online',handleOnline\)/)
  assert.match(app, /window\.removeEventListener\('offline',handleOffline\)/)
  assert.match(app, /window\.removeEventListener\('online',handleOnline\)/)
  assert.match(app, /Không có kết nối Internet/)
  assert.match(app, /Đã khôi phục kết nối Internet/)
  assert.match(app, /setTimeout\(\(\)=>setNetworkStatus\('online'\),4000\)/)
})

test('uses red for offline and green for restored connection states', () => {
  assert.match(css, /\.network-status-banner\.offline\{[^}]*background:#fff0f0/)
  assert.match(css, /\.network-status-banner\.restored\{[^}]*background:#eaf8ef/)
})
