import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

test('app-wide UI tokens define shared control sizes and spacing', async () => {
  const css = await read('../src/style.css')
  assert.match(css, /--ui-control-height:40px/)
  assert.match(css, /--ui-button-height:40px/)
  assert.match(css, /--ui-space-1:4px/)
  assert.match(css, /--ui-space-2:8px/)
  assert.match(css, /--ui-space-3:12px/)
  assert.match(css, /--ui-space-4:16px/)
  assert.match(css, /--ui-space-5:24px/)
  assert.match(css, /#root \.app-shell button\s*\{[^}]*min-height:var\(--ui-button-height\)/s)
})

test('buttons and one-line form controls share dimensions across modules', async () => {
  const css = await read('../src/style.css')
  assert.match(css, /height:var\(--ui-button-height\)/)
  assert.match(css, /height:var\(--ui-control-height\)/)
  assert.match(css, /min-height:var\(--ui-control-height\)/)
  assert.match(css, /#root \.app-shell \.field :is\(input[^]*?width:100%/s)
  assert.match(css, /#root \.app-shell \.mobile-nav-item\s*\{[^}]*min-height:48px/s)
})

test('standard tables are compact by default and wide tables opt in explicitly', async () => {
  const css = await read('../src/style.css')
  const standard = css.slice(css.lastIndexOf('BAOTRI Mini — app-wide UI consistency layer'))
  assert.match(standard, /table-layout:fixed/)
  assert.match(standard, /min-width:0/)
  assert.match(standard, /padding:8px 10px/)
  assert.match(standard, /font-size:12px!important/)
  assert.match(standard, /platform-org-table table\s*\{[^}]*min-width:780px/s)
})

test('the written UI standard documents the same control and table rules', async () => {
  const doc = await read('../docs/UI_TABLE_STANDARD.md')
  assert.match(doc, /cao \*\*40px\*\*/)
  assert.match(doc, /min-width: 0/)
  assert.match(doc, /Padding ô \| 8px 10px/)
  assert.match(doc, /4 \/ 8 \/ 12 \/ 16 \/ 24px/)
})


test('business modules use the shared table standard outside Superadmin', async () => {
  const [maintenance, reports, css] = await Promise.all([read('../src/MaintenancePanel.tsx'), read('../src/ReportsPanel.tsx'), read('../src/style.css')])
  assert.match(maintenance, /table-standard-wrap/)
  assert.match(reports, /table-standard period-report-table/)
  assert.match(css, /table-standard-wrap > table\.table-standard tbody tr:nth-child\(even\)/)
})


test('inventory catalog keeps numbering and pagination aligned across layouts', async () => {
  const inventory = await read('../src/InventoryPanel.tsx')
  assert.match(inventory, /inventory-stt-column/)
  assert.match(inventory, /pagedItems\.map/)
  assert.match(inventory, /inventoryPageSize/)
  assert.match(inventory, /Phân trang danh mục vật tư/)
  assert.match(inventory, /colSpan=\{8\}/)
})


test('inventory desktop and mobile expose one compact action menu with permission-gated actions', async () => {
  const inventory = await read('../src/InventoryPanel.tsx')
  const mobile = inventory.slice(inventory.indexOf('className="inventory-mobile-actions"'), inventory.indexOf('className="inventory-mobile-actions"') + 1800)
  assert.match(mobile, /inventory-mobile-action-menu/)
  assert.match(mobile, /<summary>Thao tác/)
  assert.match(mobile, /setPrintItem\(item\)/)
  assert.match(mobile, /openMovement\(item,'Nhập'\)/)
  assert.match(mobile, /openMovement\(item,'Xuất'\)/)
  assert.match(mobile, /openMovement\(item,'Điều chỉnh'\)/)
  assert.match(mobile, /canDelete&&isAdmin&&!item\.archivedAt/)
  assert.match(mobile, /archiveInventoryItem|archiveItem\(item\)/)
  assert.doesNotMatch(mobile, /className="soft-btn" onClick=\{\(\)=>openMovement/)
})


test('checklist, repair and maintenance have separate business navigation and views', async () => {
  const [app, maintenance] = await Promise.all([read('../src/App.tsx'), read('../src/MaintenancePanel.tsx')])
  assert.match(app, /<span>Checklist/)
  assert.match(app, /<span>Sửa chữa/)
  assert.match(app, /<span>Bảo trì/)
  assert.ok(app.includes("mode={activeModule==='maintenance'?'repair':'maintenance'}"))
  assert.ok(maintenance.includes("mode: 'repair' | 'maintenance'"))
  assert.match(maintenance, /row.kind==='Sửa chữa'/)
  assert.match(maintenance, /Kế hoạch và lịch bảo trì/)
  assert.match(maintenance, /Phiếu sửa chữa/)
  assert.match(maintenance, /loadChecklistCloud\(supabaseClient,organizationId,false\)/)
  assert.match(maintenance, /kind:'Bảo trì định kỳ'/)
  assert.match(maintenance, /kind:'Checklist'/)
  assert.match(maintenance, /<h3>Lịch sử thiết bị/)
})

test('main navigation is grouped into five compact business areas without changing module permissions', async () => {
  const app = await read('../src/App.tsx')
  const css = await read('../src/style.css')
  for (const label of ['Tổng quan', 'Tài sản', 'Công việc', 'Kế hoạch', 'Báo cáo']) assert.ok(app.includes('<span>' + label + '</span>'))
  assert.ok(app.includes('aria-expanded={expandedNavGroups.assets}'))
  assert.ok(app.includes('aria-expanded={expandedNavGroups.work}'))
  assert.ok(app.includes('aria-expanded={expandedNavGroups.plans}'))
  assert.ok(app.includes('session&&canInventoryView'))
  assert.ok(app.includes('localPreview||canViewChecklist'))
  assert.ok(app.includes('localPreview||canViewMaintenance'))
  assert.ok(app.includes("setActiveModule('maintenancePlan')"))
  assert.ok(css.includes('.nav-group-submenu'))
  assert.ok(css.includes('.nav-group-submenu .nav-subitem.active'))
})
