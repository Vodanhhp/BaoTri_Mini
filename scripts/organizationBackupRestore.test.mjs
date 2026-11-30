import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

test('backup audit is tenant-scoped, private to the server and survives tenant restores', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  assert.match(sql, /create table if not exists public\.organization_data_backup_history/)
  assert.match(sql, /enable row level security/)
  assert.match(sql, /references public\.organizations\(id\) on delete cascade/)
  assert.match(sql, /revoke all on public\.organization_data_backup_history from public, anon, authenticated/)
  assert.match(sql, /organization_data_backup_history/)
  assert.match(sql, /One SQL statement gives every table the same MVCC snapshot/)
  assert.doesNotMatch(sql, /delete from public\.organization_data_backup_history/)
})

test('backup contains every approved business domain and excludes identity, subscription and platform control tables', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  const exportList = sql.match(/v_tables text\[\] := array\[([\s\S]*?)\];/)?.[1] ?? ''
  for (const table of [
    'public.assets','public.asset_activity_history','private.asset_group_change_history',
    'public.inventory_items','public.inventory_movements','private.inventory_mutation_receipts',
    'public.checklist_category_settings','public.checklist_definitions','public.checklist_definition_versions',
    'public.checklist_tasks','public.checklist_runs','public.checklist_task_events',
    'public.maintenance_requests','public.maintenance_request_events','public.maintenance_schedule_configs',
    'public.maintenance_tasks','public.maintenance_task_events',
    'public.organization_equipment_catalog','public.organization_equipment_catalog_history',
    'private.asset_id_sequence_reservations','private.asset_id_sequences'
  ]) assert.ok(exportList.includes(table), `Missing backup table: ${table}`)
  for (const excluded of ['organization_members','member_roles','profiles','organization_plan_change_history','organization_asset_reset_state','asset_sync_events','inventory_sync_events']) {
    assert.ok(!exportList.includes(excluded), `Unexpected backup of protected/system table: ${excluded}`)
  }
})

test('restore validates file version, tenant identity, required arrays and row ownership before deleting data', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  assert.match(sql, /p_backup->>'formatVersion' is distinct from '1'/)
  assert.match(sql, /p_backup->>'organizationId' is distinct from p_organization_id::text/)
  assert.match(sql, /jsonb_typeof\(v_data->v_key\) is distinct from 'array'/)
  assert.match(sql, /asset_activity_history'\) h/)
  assert.match(sql, /inventory_movements'\) m/)
  assert.match(sql, /inventory_mutation_receipts'\) r/)
  assert.match(sql, /e->>''organization_id'' is distinct from \$2/)
  assert.ok(sql.indexOf('p_backup->>\'organizationId\'') < sql.indexOf('delete from public.assets'))
})

test('restore safely detaches and reconnects checklist and repair cyclic references', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  assert.match(sql, /update public\.checklist_tasks set run_id=null/)
  assert.match(sql, /update public\.checklist_runs set task_id=null,maintenance_request_id=null/)
  assert.match(sql, /update public\.maintenance_requests set checklist_run_id=null/)
  assert.match(sql, /set run_id=nullif\(e->>'run_id',''\)::uuid/)
  assert.match(sql, /set task_id=nullif\(e->>'task_id',''\)::uuid/)
  assert.match(sql, /set checklist_run_id=nullif\(e->>'checklist_run_id',''\)::uuid/)
})

test('restore preserves current Plan and never lowers equipment sequence counters', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  const catalogUpdate = sql.match(/update public\.organization_equipment_catalog c([\s\S]*?)if not found then/)?.[1] ?? ''
  assert.doesNotMatch(catalogUpdate, /plan_code\s*=/)
  assert.match(sql, /last_value=greatest\(current_sequence\.last_value,excluded\.last_value\)/)
})

test('restore advances every tenant cache generation after the transaction replaces business data', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  assert.match(sql, /generation=current_reset_state\.generation\+1/)
  assert.match(sql, /inventory_generation=current_reset_state\.inventory_generation\+1/)
  assert.match(sql, /checklist_generation=current_reset_state\.checklist_generation\+1/)
  assert.match(sql, /maintenance_generation=current_reset_state\.maintenance_generation\+1/)
  assert.match(sql, /set_config\('app\.asset_sync_suppress_asset_events','on',true\)/)
  assert.match(sql, /set_config\('app\.asset_sync_suppress_asset_events','off',true\)/)
  assert.match(sql, /if not v_has_reset_state then/)
  assert.match(sql, /private\.append_asset_sync_event\(/)
  assert.match(sql, /'upsert'/)
})

test('restore rebuilds inventory feed and resets each device inventory cursor before pull', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  const reset = await read('../src/lib/assetReset.ts')
  assert.match(sql, /delete from private\.inventory_sync_events where organization_id=p_organization_id/)
  assert.match(sql, /record_inventory_sync_event\(/)
  assert.match(sql, /'movement_append'/)
  assert.match(sql, /'item_archive'/)
  assert.match(reset, /db\.inventorySyncCursors\.where\('organizationId'\)\.equals\(organizationId\)\.delete\(\)/)
})

test('backup RPCs are callable only by service role after Edge Function authentication', async () => {
  const sql = await read('../supabase/migrations/20261130120000_organization_data_backup_restore.sql')
  const fn = await read('../supabase/functions/organization-data-backup/index.ts')
  assert.match(sql, /grant execute on function public\.export_organization_data_backup\(uuid,uuid,text\) to service_role/)
  assert.match(sql, /grant execute on function public\.restore_organization_data_backup\(uuid,uuid,text,text,jsonb\) to service_role/)
  assert.match(fn, /admin\.auth\.getUser\(token\)/)
  assert.match(fn, /membership\.role!=='admin'/)
  assert.match(fn, /membership\.status!=='active'/)
})

test('tenant UI requires a downloaded pre-restore backup and a second explicit confirmation', async () => {
  const ui = await read('../src/PlanChangePanels.tsx')
  assert.match(ui, /Tải bản sao lưu/)
  assert.match(ui, /Ngày giờ sao lưu/)
  assert.match(ui, /organizationName/)
  assert.match(ui, /Tạo bản dự phòng hiện tại trước khi khôi phục/)
  assert.match(ui, /Tôi đã lưu file dự phòng/)
  assert.match(ui, /Xác nhận khôi phục toàn bộ dữ liệu/)
  assert.match(ui, /action:'restore'/)
  assert.match(ui, /historyTab==='backup'/)
  assert.match(ui, /historyTab==='restore'/)
})
