import type { MascotReaction } from './types'

export { WebsiteBot, default } from './WebsiteBot'
export { Mascot } from './Mascot'
export { ChatBox } from './ChatBox'
export { createKnowledgeSearch } from './search'
export { createLocalStorageAdapter, createMemoryStorageAdapter } from './storage'
export { buildThemeVariables, DEFAULT_THEME } from './theme'
export { initWebsiteBot } from './vanilla'
export * from './types'

/**
 * Trigger any mascot reaction programmatically from anywhere in your application.
 */
export function triggerMascotReaction(
  reaction: MascotReaction,
  options?: { duration?: number; text?: string }
): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('mascot:react', {
        detail: {
          reaction,
          duration: options?.duration,
          text: options?.text,
        },
      })
    )
  }
}

/**
 * Open the chatbot panel programmatically.
 */
export function openChatbot(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('website-bot:open'))
  }
}

/**
 * Close the chatbot panel programmatically.
 */
export function closeChatbot(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('website-bot:close'))
  }
}

/**
 * Toggle the chatbot panel programmatically.
 */
export function toggleChatbot(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('website-bot:toggle'))
  }
}
