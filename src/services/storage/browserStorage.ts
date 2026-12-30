import type { StorageAdapter } from './types'

/** Local browser storage adapter. Data stays on this device. */
export const browserStorage: StorageAdapter = {
  async get<T>(key: string): Promise<T | null> {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw) as T
  },
  async set<T>(key: string, value: T): Promise<void> {
    window.localStorage.setItem(key, JSON.stringify(value))
  },
  async remove(key: string): Promise<void> {
    window.localStorage.removeItem(key)
  },
}
