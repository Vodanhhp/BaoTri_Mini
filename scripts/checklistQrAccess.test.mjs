import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const access = await readFile(new URL('../src/lib/checklistQrAccess.ts', import.meta.url), 'utf8')
const panel = await readFile(new URL('../src/ChecklistPanel.tsx', import.meta.url), 'utf8')
const scanner = await readFile(new URL('../src/ChecklistQrScanner.tsx', import.meta.url), 'utf8')

test('equipment Checklist requires the exact scanned or manually entered asset', () => {
  assert.match(access, /targetKind === 'equipment' \\|\\| Boolean\\(task\\.definitionSnapshot\\.targetAssetId\\)/)
  assert.match(access, /task\\.definitionSnapshot\\.targetAssetId === scannedAssetId/)
  assert.match(access, /if \\(!checklistTaskRequiresQr\\(task\\)\\) return true/)
})

test('pending Checklist tasks remain visible before QR scanning', () => {
  assert.match(panel, /const periodTasks=allPeriodTasks/)
  assert.match(panel, /periodTasks\\.map\\(task=>/)
  assert.match(panel, /onClick=\\{\\(\\)=>requestTaskExecution\\(task,runnable\\)\\}>Thực hiện<\\/button>/)
})

test('the Execute action opens the scanner for equipment and starts infrastructure tasks directly', () => {
  assert.match(panel, /const requestTaskExecution=\\(task:ChecklistTask,item:ChecklistDefinition\\)=>/)
  assert.match(panel, /if\\(checklistTaskRequiresQr\\(task\\)\\)\\{[\\s\\S]*?setPendingQrTask\\(\\{task,item\\}\\)[\\s\\S]*?setShowQrScanner\\(true\\)/)
  assert.match(panel, /void beginTask\\(task,item,null\\)/)
  assert.match(panel, /expectedAssetId!==asset\\.id/)
  assert.match(panel, /void beginTask\\(pending\\.task,pending\\.item,asset\\.id\\)/)
})

test('the overview does not open the scanner globally before a task is selected', () => {
  assert.doesNotMatch(panel, /checklist-open-scanner/)
  assert.match(panel, /Chọn đúng công việc rồi nhấn <b>Thực hiện<\\/b>/)
})

test('PC and mobile scanner retains camera scanning and manual code entry', () => {
  assert.match(scanner, /navigator\\.mediaDevices\\.getUserMedia/)
  assert.match(scanner, /HOẶC NHẬP MÃ THỦ CÔNG/)
  assert.match(scanner, /onDetected\\(manualCode\\.trim\\(\\)\\)/)
})
