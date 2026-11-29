import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const access = await readFile(new URL('../src/lib/checklistQrAccess.ts', import.meta.url), 'utf8')
const panel = await readFile(new URL('../src/ChecklistPanel.tsx', import.meta.url), 'utf8')
const scanner = await readFile(new URL('../src/ChecklistQrScanner.tsx', import.meta.url), 'utf8')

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

test('equipment tasks are hidden from overview and dashboard until their exact asset is recognized', () => {
  assert.match(panel, /allPeriodTasks\.filter\(task=>canShowChecklistTaskForAsset\(task,scannedAssetId\)\)/)
  assert.match(panel, /canShowChecklistTaskForAsset\(task,scannedAssetId\)/)
  assert.match(panel, /canShowChecklistTaskForAsset\(taskSnapshot,scannedAssetId\)/)
  assert.match(panel, /const actionable=tasks\.filter\(item=>canShowChecklistTaskForAsset\(item,null\)/)
  assert.match(panel, /const missed=tasks\.filter\(item=>canShowChecklistTaskForAsset\(item,null\)/)
  assert.match(panel, /const missedTasks=tasks\.filter\(item=>canShowChecklistTaskForAsset\(item,scannedAssetId\)/)
  assert.match(panel, /const scannedSuggestions=suggestions\.filter\(item=>item\.targetAssetId===scannedAssetId\)/)
  assert.match(panel, /running\.targetAssetId&&running\.targetAssetId!==scannedAssetId/)
})

test('PC and mobile scanner retains camera scanning and manual code entry', () => {
  assert.match(scanner, /navigator\.mediaDevices\.getUserMedia/)
  assert.match(scanner, /HOẶC NHẬP MÃ THỦ CÔNG/)
  assert.match(scanner, /onDetected\(manualCode\.trim\(\)\)/)
})
