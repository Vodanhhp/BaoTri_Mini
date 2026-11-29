import test from 'node:test'
import assert from 'node:assert/strict'
import ExcelJS from 'exceljs'

test('ExcelJS can create, serialize and reload a workbook with the pinned uuid override', async () => {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Compatibility')
  sheet.addRow(['Mã thiết bị', 'Tên thiết bị'])
  sheet.addRow(['TB-001', 'Máy bơm'])
  const buffer = await workbook.xlsx.writeBuffer()
  assert.ok(buffer.byteLength > 0)

  const restored = new ExcelJS.Workbook()
  await restored.xlsx.load(buffer)
  assert.equal(restored.getWorksheet('Compatibility')?.getCell('A2').value, 'TB-001')
  assert.equal(restored.getWorksheet('Compatibility')?.getCell('B2').value, 'Máy bơm')
})
