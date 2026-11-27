export const LOCAL_SAVE_KEY = '3d-printer-tycoon-v2'
export const LEGACY_SAVE_KEY = '3d-printer-tycoon-v1'

export function parseProgress(raw) {
  try {
    const value = JSON.parse(raw)
    return value && Number.isFinite(value.money) ? value : null
  } catch {
    return null
  }
}
