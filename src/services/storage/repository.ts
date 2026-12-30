import { browserStorage } from './browserStorage'
import type { StorageAdapter } from './types'

/** Repositories depend on an adapter, so Capacitor SQLite can replace browser storage later. */
export class Repository<T> {
  constructor(private readonly key: string, private readonly storage: StorageAdapter = browserStorage) {}
  getAll(): Promise<T | null> { return this.storage.get<T>(this.key) }
  save(value: T): Promise<void> { return this.storage.set(this.key, value) }
  clear(): Promise<void> { return this.storage.remove(this.key) }
}
