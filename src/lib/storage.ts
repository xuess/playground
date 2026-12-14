/**
 * localStorage can throw in private windows, embedded webviews and when the
 * quota is full. The dream should keep working even when storage is shy.
 */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // A private little dream still works without storage.
  }
}

export function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to do.
  }
}
