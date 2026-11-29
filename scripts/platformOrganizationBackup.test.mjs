import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = path => readFile(new URL(path, import.meta.url), 'utf8')

test('tenant backup is exposed only in the Super Admin workspace', async () => {
  const panel = await read('../src/PlatformAdminPanel.tsx')
  const backupUi = await read('../src/PlatformBackupPanel.tsx')
  assert.match(panel, /platform-backups/)
  assert.match(panel, /PlatformBackupPanel client=\{client\}/)
  assert.match(backupUi, /Chỉ Superadmin/)
  assert.match(backupUi, /Tạo backup ngay/)
  assert.match(backupUi, /Tải về/)
  assert.match(backupUi, /Hoàn tất/)
  assert.doesNotMatch(backupUi, /action:\s*['\"]restore/i)
})

test('backup endpoint validates platform owner and constrains all paths to selected tenant', async () => {
  const edge = await read('../supabase/functions/platform-organization-backup/index.ts')
  assert.match(edge, /PLATFORM_OWNER_EMAIL/)
  assert.match(edge, /PREVIEW_ORIGIN/)
  assert.match(edge, /auth\.getUser\(token\)/)
  assert.match(edge, /email_confirmed_at/)
  assert.match(edge, /createBucket\(BUCKET/)
  assert.match(edge, /public:false/)
  assert.match(edge, /path\.startsWith\(organizationId\+'/)
  assert.match(edge, /createSignedUrl\(path,60\)/)
  assert.match(edge, /platform_export_organization_backup/)
  assert.match(edge, /platform_record_organization_backup_event/)
  assert.match(edge, /platform_update_organization_backup_event/)
  assert.doesNotMatch(edge, /from\('platform_organization_backup_events'\)/)
  assert.doesNotMatch(edge, /service_role.*console\.log/i)
})

test('backup export RPC is service-role-only and has an explicit tenant table allowlist', async () => {
  const migration = await read('../supabase/migrations/20261129164309_platform_organization_backup_export.sql')
  assert.match(migration, /alter table public\.platform_organization_backup_events enable row level security/)
  assert.match(migration, /revoke all on function public\.platform_export_organization_backup/)
  assert.match(migration, /grant execute on function public\.platform_export_organization_backup\(uuid,uuid\)\s+to service_role/)
  assert.match(migration, /p_organization_id/)
  assert.match(migration, /where t\.organization_id = \$1/)
  assert.match(migration, /baotri-organization-backup/)
  const schemaMigration = await read('../supabase/migrations/20261129164847_platform_backup_schema_version.sql')
  assert.match(schemaMigration, /schemaVersion/)
  assert.match(schemaMigration, /supabase_migrations\.schema_migrations/)
  assert.match(migration, /Object-storage files and images are not included/)
  const auditMigration = await read('../supabase/migrations/20261129164529_platform_backup_audit_rpcs.sql')
  assert.match(auditMigration, /platform_record_organization_backup_event/)
  assert.match(auditMigration, /platform_update_organization_backup_event/)
  assert.match(auditMigration, /grant execute on function public\.platform_record_organization_backup_event[\s\S]*to service_role/)
})
