import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const schedule = await readFile(new URL('../src/lib/checklistSchedule.ts', import.meta.url), 'utf8')
const panel = await readFile(new URL('../src/ChecklistPanel.tsx', import.meta.url), 'utf8')
const cloud = await readFile(new URL('../src/lib/checklistCloud.ts', import.meta.url), 'utf8')

test('Checklist distinguishes future, valid and expired execution windows', () => {
  assert.match(schedule, /if\(dueMs>nowMs\)return 'upcoming'/)
  assert.match(schedule, /return nowMs-dueMs<CHECKLIST_GRACE_PERIOD_MS\?'available':'expired'/)
})

test('Checklist actions are disabled before due time and guarded in handlers', () => {
  assert.match(panel, /checklistTaskExecutionState\(task\.dueAt\)!=='available'/)
  assert.match(panel, /Chưa đến giờ thực hiện Checklist/)
  assert.match(panel, /new Date\(current\.dueAt\)\.getTime\(\)>Date\.now\(\)/)
  assert.match(panel, /new Date\(latest\.dueAt\)\.getTime\(\)>Date\.now\(\)/)
})

test('Cloud claim translates the timing guard into a user-facing business message', () => {
  assert.match(cloud, /error\.code==='55000'/)
  assert.match(cloud, /đã quá thời gian cho phép \(24 giờ\)/)
})
