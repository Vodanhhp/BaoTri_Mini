import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const access = await readFile(new URL('../src/lib/checklistQrAccess.ts', import.meta.url), 'utf8')
const panel = await readFile(new URL('../src/ChecklistPanel.tsx', import.meta.url), 'utf8')
const scanner = await readFile(new URL('../src/ChecklistQrScanner.tsx', import.meta.url), 'utf8')

test('equipment Checklist requires the exact scanned or manually entered asset', () => {
  assert.ok(access.includes("targetKind === 'equipment' || Boolean(task.definitionSnapshot.targetAssetId)"))
  assert.ok(access.includes('expected === normalizeAssetIdentifier(asset.id) || expected === normalizeAssetIdentifier(asset.code) || Boolean(expectedCode && expectedCode === normalizeAssetIdentifier(asset.code))'))
  assert.ok(access.includes('export function checklistTaskMatchesAsset'))
  assert.ok(access.includes('expectedCode === normalizeAssetIdentifier(scannedAssetCode)'))
  assert.ok(access.includes('if (!checklistTaskRequiresQr(task)) return true'))
})

test('pending Checklist tasks remain visible before QR scanning', () => {
  assert.ok(panel.includes('const periodTasks=allPeriodTasks'))
  assert.ok(panel.includes('periodTasks.map(task=>'))
  assert.ok(panel.includes('onClick={()=>requestTaskExecution(task,runnable)}>Thực hiện</button>'))
})

test('the Execute action opens the scanner for equipment and starts infrastructure tasks directly', () => {
  assert.ok(panel.includes('const requestTaskExecution=(task:ChecklistTask,item:ChecklistDefinition)=>'))
  assert.ok(panel.includes('setPendingQrTask({task,item})'))
  assert.ok(panel.includes('setShowQrScanner(true)'))
  assert.ok(panel.includes('void beginTask(task,item,null)'))
  assert.ok(panel.includes('checklistTaskMatchesAsset(pendingQrTask.task,asset)'))
  assert.ok(panel.includes('void beginTask(pending.task,pending.item,asset.id,asset.code)'))
  assert.ok(panel.includes('const [scannedAssetCode,setScannedAssetCode]=useState<string|null>(null)'))
  assert.ok(panel.includes('canShowChecklistTaskForAsset(taskSnapshot,scannedAssetId,scannedAssetCode)'))
  assert.ok(panel.includes('normalizeAssetId(running.targetAssetCode)!==normalizeAssetId(scannedAssetCode)'))
})

test('the overview does not open the scanner globally before a task is selected', () => {
  assert.ok(!panel.includes('checklist-open-scanner'))
  assert.ok(panel.includes('Chọn đúng công việc rồi nhấn <b>Thực hiện</b>'))
})

test('web overview counts only due equipment Checklist tasks without requiring QR first', () => {
  const summary = panel.slice(panel.indexOf('export function ChecklistDashboardSummary'), panel.indexOf('export default function ChecklistPanel'))
  assert.ok(summary.includes("const upcoming=tasks.filter(item=>"))
  assert.ok(summary.includes('Việc đến hạn cần làm'))
  assert.ok(summary.includes('Việc sắp đến hạn'))
  assert.ok(summary.includes('checklist-dashboard-card'))
  assert.ok(!summary.includes('checklist-definition-list'))
  assert.ok(summary.includes('Quét QR chỉ bắt buộc khi nhấn Thực hiện'))
  assert.ok(!summary.includes('canShowChecklistTaskForAsset'))
})

test('PC and mobile scanner retains camera scanning and manual code entry', () => {
  assert.ok(scanner.includes('navigator.mediaDevices.getUserMedia'))
  assert.ok(scanner.includes('HOẶC NHẬP MÃ THỦ CÔNG'))
  assert.ok(scanner.includes('onDetected(manualCode.trim())'))
})

test('cloud Checklist tasks retain the printed asset code for Local/Cloud UUID mapping', async () => {
  const cloud = await readFile(new URL('../src/lib/checklistCloud.ts', import.meta.url), 'utf8')
  const db = await readFile(new URL('../src/db.ts', import.meta.url), 'utf8')
  const schedule = await readFile(new URL('../src/lib/checklistSchedule.ts', import.meta.url), 'utf8')
  assert.ok(cloud.includes('snapshot.targetAssetCode||snapshot.target_asset_code||definition?.targetAssetCode'))
  assert.ok(db.includes('targetAssetCode?: string'))
  assert.ok(schedule.includes('targetAssetCode:definition.targetAssetCode'))
})
