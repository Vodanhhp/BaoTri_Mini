import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

test('dashboard includes pending maintenance requests and recurring maintenance schedules', async () => {
  const panel = await read('../src/MaintenancePanel.tsx')
  const summary = panel.slice(panel.indexOf('export function MaintenanceDashboardSummary'), panel.indexOf('export function MaintenanceAssetHistory'))
  assert.match(summary, /bundle\.requests;tasks=bundle\.tasks/)
  assert.match(summary, /db\.maintenanceTasks\.where\('organizationId'\)/)
  assert.match(summary, /setOpenTasks\(tasks\.filter\(row=>row\.status!=='Hoàn thành'\)/)
  assert.match(summary, /openTasks\.map\(row/)
  assert.match(summary, /Lịch bảo dưỡng:/)
  assert.match(summary, /Quá hạn/)
})

test('dashboard lists open Checklist tasks, including equipment tasks before QR execution', async () => {
  const panel = await read('../src/ChecklistPanel.tsx')
  const summary = panel.slice(panel.indexOf('export function ChecklistDashboardSummary'), panel.indexOf('export default function ChecklistPanel'))
  assert.match(summary, /const openTasks=tasks\.filter\(item=>item\.status==='Chờ thực hiện'\|\|item\.status==='Đang thực hiện'\|\|item\.status==='Quá hạn'\)/)
  assert.match(summary, /const upcoming= openTasks\.filter/)
  assert.match(summary, /checklist-dashboard-card/)
  assert.doesNotMatch(summary, /checklist-definition-list/)
  assert.match(summary, /Quét QR chỉ bắt buộc khi nhấn Thực hiện/)
  assert.doesNotMatch(summary, /canShowChecklistTaskForAsset/)
})

test('dashboard excludes stored equipment from active totals and shows actionable asset and inventory alerts', async () => {
  const app = await read('../src/App.tsx')
  assert.match(app, /item\.status !== 'Thanh lý' && item\.status !== 'Lưu kho'/)
  assert.match(app, /activeAssets\.filter\(item=>item\.status==='Đang sửa chữa'\|\|item\.status==='Ngừng sử dụng'\)/)
  assert.match(app, /VẬT TƯ CẦN BỔ SUNG/)
  assert.match(app, /item\.quantity<=item\.minQuantity/)
  assert.doesNotMatch(app, /overview-future/)
})
