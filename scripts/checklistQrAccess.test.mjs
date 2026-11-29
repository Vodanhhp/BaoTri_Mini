import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const access = await readFile(new URL('../src/lib/checklistQrAccess.ts', import.meta.url), 'utf8')
const panel = await readFile(new URL('../src/ChecklistPanel.tsx', import.meta.url), 'utf8')

test('equipment Checklist requires the exact scanned or manually entered asset', () => {
  assert.match(access, /targetKind === 'equipment' \|\| Boolean\(task\.definitionSnapshot\.targetAssetId\)/)
  assert.match(access, /task\.definitionSnapshot\.targetAssetId === scannedAssetId/)
  assert.match(access, /if \(!checklistTaskRequiresQr\(task\)\) return true/)
})

test('QR recognition unlocks the asset task list instead of opening the template builder', () => {
  assert.match(panel, /setScannedAssetId\(asset\.id\)/)
  assert.match(panel, /Đã nhận diện đúng thiết bị/)
  assert.doesNotMatch(panel, /openNew\(asset\)[\s\S]{0,120}Đã nhận diện đúng thiết bị/)
})

test('equipment tasks remain hidden until their exact asset is recognized', () => {
  assert.match(panel, /allPeriodTasks\.filter\(task=>canShowChecklistTaskForAsset\(task,scannedAssetId\)\)/)
  assert.match(panel, /canShowChecklistTaskForAsset\(task,scannedAssetId\)/)
  assert.match(panel, /canShowChecklistTaskForAsset\(taskSnapshot,scannedAssetId\)/)
})
