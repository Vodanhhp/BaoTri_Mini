import test from 'node:test'
import assert from 'node:assert/strict'
import { canShowChecklistTaskForAsset, checklistTaskRequiresQr } from '../src/lib/checklistQrAccess.ts'

const equipmentTask = (targetAssetId = 'asset-1') => ({
  definitionSnapshot: { targetKind: 'equipment', targetAssetId }
})
const infrastructureTask = () => ({
  definitionSnapshot: { targetKind: 'system' }
})

test('equipment Checklist requires QR/manual asset recognition', () => {
  const task = equipmentTask()
  assert.equal(checklistTaskRequiresQr(task), true)
  assert.equal(canShowChecklistTaskForAsset(task, null), false)
  assert.equal(canShowChecklistTaskForAsset(task, 'asset-2'), false)
  assert.equal(canShowChecklistTaskForAsset(task, 'asset-1'), true)
})

test('equipment task with missing asset binding remains locked', () => {
  const task = equipmentTask('')
  assert.equal(canShowChecklistTaskForAsset(task, 'asset-1'), false)
})

test('system infrastructure Checklist is visible without scanning', () => {
  const task = infrastructureTask()
  assert.equal(checklistTaskRequiresQr(task), false)
  assert.equal(canShowChecklistTaskForAsset(task, null), true)
})
