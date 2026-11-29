import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const panel = await readFile(new URL('../src/MaintenancePanel.tsx', import.meta.url), 'utf8')

test('Maintenance equipment selectors exclude archived and deleted assets', () => {
  assert.match(panel, /const selectableAssets = assets\.filter\(asset => !asset\.deletedAt && !asset\.archivedAt\)/)
  assert.equal((panel.match(/selectableAssets\.map\(asset=>/g) || []).length, 2)
  assert.doesNotMatch(panel, /assets\.filter\(asset=>!asset\.deletedAt\)/)
})

test('Maintenance save handlers reject stale archived/deleted asset selections', () => {
  assert.match(panel, /requestEditor\.targetKind\|\|'equipment'\)===?'equipment'[^\n]*selectableAssets\.some\(asset=>asset\.id===requestEditor\.assetId\)/)
  assert.match(panel, /selectableAssets\.some\(asset=>asset\.id===taskEditor\.assetId\)/)
  assert.match(panel, /Thiết bị đã lưu trữ hoặc đã xóa khỏi danh sách quản lý/)
})
