import type { ChatMessage, ChatStorage } from './types'

export function createLocalStorageAdapter(): ChatStorage {
  return {
    load(key: string): ChatMessage[] | null {
      if (typeof window === 'undefined') return null
      try {
        const item = window.localStorage.getItem(key)
        return item ? (JSON.parse(item) as ChatMessage[]) : null
      } catch (e) {
        console.warn('website-bot: failed to load storage', e)
        return null
      }
    },
    save(key: string, messages: ChatMessage[]): void {
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(key, JSON.stringify(messages))
      } catch (e) {
        console.warn('website-bot: failed to save storage', e)
      }
    },
    clear(key: string): void {
      if (typeof window === 'undefined') return
      try {
        window.localStorage.removeItem(key)
      } catch (e) {
        console.warn('website-bot: failed to clear storage', e)
      }
    },
  }
}

export function createMemoryStorageAdapter(): ChatStorage {
  const store = new Map<string, ChatMessage[]>()
  return {
    load(key: string) {
      return store.get(key) ?? null
    },
    save(key: string, messages: ChatMessage[]) {
      store.set(key, messages)
    },
    clear(key: string) {
      store.delete(key)
    },
  }
}
