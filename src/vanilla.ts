import React from 'react'
import ReactDOM from 'react-dom/client'
import { WebsiteBot } from './WebsiteBot'
import type { WebsiteBotProps, ChatKnowledge } from './types'

export interface InitWebsiteBotOptions extends Omit<WebsiteBotProps, 'knowledge'> {
  knowledge: ChatKnowledge | string
  containerId?: string
}

/**
 * Initializes and mounts WebsiteBot onto any standard HTML webpage without writing React code.
 *
 * @example
 * ```html
 * <script type="module">
 *   import { initWebsiteBot } from './dist/index.js'
 *   initWebsiteBot({
 *     knowledge: './knowledge.json',
 *     assistantId: 'my-site',
 *   })
 * </script>
 * ```
 */
export async function initWebsiteBot(options: InitWebsiteBotOptions) {
  if (typeof window === 'undefined') return

  let resolvedKnowledge: ChatKnowledge
  if (typeof options.knowledge === 'string') {
    const res = await fetch(options.knowledge)
    resolvedKnowledge = (await res.json()) as ChatKnowledge
  } else {
    resolvedKnowledge = options.knowledge
  }

  const containerId = options.containerId ?? 'website-bot-root'
  let container = document.getElementById(containerId)
  if (!container) {
    container = document.createElement('div')
    container.id = containerId
    document.body.appendChild(container)
  }

  const root = ReactDOM.createRoot(container)
  root.render(
    React.createElement(WebsiteBot, {
      ...options,
      knowledge: resolvedKnowledge,
    })
  )

  return {
    unmount: () => root.unmount(),
    open: () => window.dispatchEvent(new Event('website-bot:open')),
    close: () => window.dispatchEvent(new Event('website-bot:close')),
    toggle: () => window.dispatchEvent(new Event('website-bot:toggle')),
  }
}
