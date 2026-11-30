import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL('../'+path, import.meta.url), 'utf8')

test('maintenance configurations are independently scoped to equipment with user-selected dates', async () => {
  const manager = await read('src/MaintenanceScheduleManager.tsx')
  const migration = await read('supabase/migrations/20261130035536_maintenance_multi_level_schedule_configs.sql')
  assert.match(manager, /fixedAssetId/)
  assert.match(manager, /Ngày bắt đầu/)
  assert.match(manager, /Ngày bảo trì đầu tiên/)
  assert.match(manager, /Cấp 1/)
  assert.match(manager, /Cấp 2/)
  assert.match(manager, /Cấp 3/)
  assert.match(migration, /first_due_date date not null/)
  assert.match(migration, /first_due_date>=start_date/)
  assert.match(migration, /private\.has_org_permission\(p_organization_id,'maintenance\.create'\)/)
})

test('maintenance plan supports week, month, quarter and year and prevents duplicate occurrences', async () => {
  const manager = await read('src/MaintenanceScheduleManager.tsx')
  const panel = await read('src/MaintenancePanel.tsx')
  const migration = await read('supabase/migrations/20261130035536_maintenance_multi_level_schedule_configs.sql')
  for (const period of ['week','month','quarter','year']) {
    assert.ok(manager.includes('value="'+period+'"') || panel.includes('value="'+period+'"'), 'missing '+period+' period')
  }
  assert.match(migration, /maintenance_tasks_schedule_occurrence_unique/)
  assert.match(migration, /on conflict\(organization_id,schedule_config_id,occurrence_date\).*do nothing/s)
  assert.match(panel, /row\.scheduleConfigId/)
})

test('completed maintenance tasks are immutable in Cloud and locked in the interface', async () => {
  const panel = await read('src/MaintenancePanel.tsx')
  const migration = await read('supabase/migrations/20261130035744_maintenance_completed_task_immutability.sql')
  assert.match(panel, /disabled=\{row\.status==='Hoàn thành'\}/)
  assert.match(panel, /row\.status!=='Hoàn thành'.*setTaskEditor/s)
  assert.match(migration, /old\.status='Hoàn thành' and new is distinct from old/)
  assert.match(migration, /maintenance_tasks_completed_immutable/)
})


test('maintenance schedule manager displays structured Supabase errors instead of [object Object]', async () => {
  const manager = await read('src/MaintenanceScheduleManager.tsx')
  assert.match(manager, /const formatError=\(error:unknown\):string=>/)
  assert.match(manager, /value\.message/)
  assert.match(manager, /value\.details/)
  assert.match(manager, /value\.hint/)
  assert.match(manager, /value\.code/)
  assert.doesNotMatch(manager, /String\(e\)/)
})

test('maintenance schedule manager maps displayed equipment codes to Cloud UUIDs for save and existing config display', async () => {
  const manager = await read('src/MaintenanceScheduleManager.tsx')
  assert.match(manager, /client\.from\('assets'\)\.select\('id,code'\)/)
  assert.match(manager, /codeById\.get\(config\.assetId\)/)
  assert.match(manager, /client\.from\('assets'\)\.select\('id'\)/)
  assert.match(manager, /\.eq\('code',assetCode\)/)
  assert.match(manager, /asset_id:assetRow\.id/)
  assert.match(manager, /x\.code===id/)
})
