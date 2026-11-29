export type ChecklistQrAccessTask = {
  definitionSnapshot: {
    targetKind?: 'equipment' | 'system'
    targetAssetId?: string
  }
}

/** Equipment-bound Checklist tasks stay hidden until their exact asset is scanned or entered. */
export function checklistTaskRequiresQr(task: ChecklistQrAccessTask): boolean {
  return task.definitionSnapshot.targetKind === 'equipment' || Boolean(task.definitionSnapshot.targetAssetId)
}

/** System/infrastructure tasks without an asset binding are available without a QR scan. */
export function canShowChecklistTaskForAsset(task: ChecklistQrAccessTask, scannedAssetId: string | null): boolean {
  if (!checklistTaskRequiresQr(task)) return true
  return Boolean(scannedAssetId && task.definitionSnapshot.targetAssetId && task.definitionSnapshot.targetAssetId === scannedAssetId)
}
