export type ChecklistQrAccessTask = {
  definitionSnapshot: {
    targetKind?: 'equipment' | 'system'
    targetAssetId?: string
    targetAssetCode?: string
  }
}

export type ChecklistQrAssetIdentity = {
  id: string
  code?: string
}

const normalizeAssetIdentifier = (value?: string | null) =>
  (value || '').trim().toLocaleLowerCase('vi')

/** Equipment-bound Checklist tasks stay hidden until their exact asset is scanned or entered. */
export function checklistTaskRequiresQr(task: ChecklistQrAccessTask): boolean {
  return task.definitionSnapshot.targetKind === 'equipment' || Boolean(task.definitionSnapshot.targetAssetId)
}

/** Match the immutable task target against either the asset UUID or its printed management code. */
export function checklistTaskMatchesAsset(task: ChecklistQrAccessTask, asset: ChecklistQrAssetIdentity): boolean {
  const expected = normalizeAssetIdentifier(task.definitionSnapshot.targetAssetId)
  if (!expected) return false
  const expectedCode = normalizeAssetIdentifier(task.definitionSnapshot.targetAssetCode)
  return expected === normalizeAssetIdentifier(asset.id) || expected === normalizeAssetIdentifier(asset.code) || Boolean(expectedCode && expectedCode === normalizeAssetIdentifier(asset.code))
}

/** System/infrastructure tasks without an asset binding are available without a QR scan. */
export function canShowChecklistTaskForAsset(task: ChecklistQrAccessTask, scannedAssetId: string | null, scannedAssetCode?: string | null): boolean {
  if (!checklistTaskRequiresQr(task)) return true
  const expectedId = normalizeAssetIdentifier(task.definitionSnapshot.targetAssetId)
  const expectedCode = normalizeAssetIdentifier(task.definitionSnapshot.targetAssetCode)
  return Boolean((scannedAssetId && expectedId && expectedId === normalizeAssetIdentifier(scannedAssetId)) || (scannedAssetCode && expectedCode && expectedCode === normalizeAssetIdentifier(scannedAssetCode)))
}
