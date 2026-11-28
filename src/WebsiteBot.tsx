import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Mascot } from './Mascot'
import { ChatBox } from './ChatBox'
import { createKnowledgeSearch } from './search'
import { createLocalStorageAdapter } from './storage'
import { buildThemeVariables, DEFAULT_THEME } from './theme'
import type {
  ChatAction,
  ChatMessage,
  MascotReaction,
  WebsiteBotProps,
} from './types'
import './styles.css'

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
const NAV_PENDING_KEY = 'website-bot:pending-open'

export function WebsiteBot({
  knowledge,
  assistantId,
  persist = true,
  storage,
  onNavigate,
  className = '',
  style,
  defaultOpen = false,
  theme,
  triggerElement,
  triggerImage,
  triggerIcon,
  triggerAriaLabel = 'Open chat assistant',
  mascot,
  footer,
}: WebsiteBotProps) {
  const brand =
    assistantId ??
    knowledge.knowledgeBase?.brand ??
    knowledge.assistant?.name ??
    'website-bot'

  const storageKey = `website-bot:${String(brand)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')}:v1`

  const adapter = useMemo(() => storage ?? createLocalStorageAdapter(), [storage])
  const search = useMemo(() => createKnowledgeSearch(knowledge), [knowledge])

  const welcomeMessage =
    knowledge.assistant?.welcomeMessage ??
    `Hello! I am ${
      theme?.headerTitle ?? knowledge.assistant?.name ?? 'your assistant'
    }. How can I help you today?`

  const initialMessages = (): ChatMessage[] => {
    if (typeof window !== 'undefined' && persist) {
      const saved = adapter.load(storageKey)
      if (saved?.length) return saved
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        content: welcomeMessage,
        timestamp: Date.now(),
        suggestions: (knowledge.assistant?.quickSuggestions ?? []).map(
          (s) => s.label
        ),
      },
    ]
  }

  // Check if navigation previously marked chat as pending to open
  const shouldOpenAfterNav = () => {
    if (typeof window === 'undefined') return false
    try {
      const pending = window.sessionStorage.getItem(NAV_PENDING_KEY)
      if (pending === 'true') {
        window.sessionStorage.removeItem(NAV_PENDING_KEY)
        return true
      }
    } catch {
      // ignore
    }
    return false
  }

  const [open, setOpen] = useState(() => defaultOpen || shouldOpenAfterNav())
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [typing, setTyping] = useState(false)
  const [mascotReaction, setMascotReaction] = useState<MascotReaction | null>(null)
  const [hideBubble, setHideBubble] = useState(false)
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  )

  const speakTimerRef = useRef<number | null>(null)
  const botContainerRef = useRef<HTMLDivElement>(null)

  // Track responsive screen size
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Save messages to storage
  useEffect(() => {
    if (persist) adapter.save(storageKey, messages)
  }, [messages, persist, adapter, storageKey])

  // Custom window event triggers
  useEffect(() => {
    const toggle = () => setOpen((prev: boolean) => !prev)
    const show = () => setOpen(true)
    const hide = () => setOpen(false)

    window.addEventListener('website-bot:toggle', toggle)
    window.addEventListener('website-bot:open', show)
    window.addEventListener('website-bot:close', hide)
    // Backwards compatibility with previous event name
    window.addEventListener('mascot-chat:toggle', toggle)
    window.addEventListener('mascot-chat:open', show)

    return () => {
      window.removeEventListener('website-bot:toggle', toggle)
      window.removeEventListener('website-bot:open', show)
      window.removeEventListener('website-bot:close', hide)
      window.removeEventListener('mascot-chat:toggle', toggle)
      window.removeEventListener('mascot-chat:open', show)
    }
  }, [])

  // Auto-navigate handler
  const executeNavigation = useCallback(
    (targetPath: string) => {
      // 1. Trigger mascot thinking reaction
      setMascotReaction('thinking')
      setHideBubble(true)

      // 2. Set pending-open flag so chat box opens after page loads
      try {
        window.sessionStorage.setItem(NAV_PENDING_KEY, 'true')
      } catch {
        // ignore
      }

      // 3. Navigate via SPA callback or window location
      if (onNavigate) {
        onNavigate(targetPath)
        // In SPA, wait briefly and trigger welcome reaction
        window.setTimeout(() => {
          setOpen(true)
          setMascotReaction('speaking')
          setHideBubble(true)
          window.setTimeout(() => setMascotReaction(null), 2500)
        }, 350)
      } else {
        window.location.assign(targetPath)
      }
    },
    [onNavigate]
  )

  // Action dispatcher
  const handleAction = useCallback(
    (action: ChatAction) => {
      if (action.type === 'navigate') {
        executeNavigation(action.target)
      } else if (action.type === 'external_link') {
        window.open(action.url, '_blank', 'noopener,noreferrer')
      } else if (action.type === 'call') {
        const phone =
          action.phone ??
          ((knowledge.organization?.phones as string[])?.[0] || '')
        if (phone) window.location.href = `tel:${phone.replace(/[^+\d]/g, '')}`
      } else if (action.type === 'whatsapp') {
        const waUrl =
          action.url ?? (knowledge.organization?.whatsapp as string)
        if (waUrl) window.open(waUrl, '_blank', 'noopener,noreferrer')
      }
    },
    [executeNavigation, knowledge]
  )

  // Send message
  const handleSend = useCallback(
    (raw: string) => {
      const q = raw.trim()
      if (!q || typing) return

      // Add user message
      setMessages((prev: ChatMessage[]) => [
        ...prev,
        { id: uid(), role: 'user', content: q, timestamp: Date.now() },
      ])
      setInput('')
      setTyping(true)

      // While generating/searching: Mascot thinking!
      setMascotReaction('thinking')
      setHideBubble(true)

      window.setTimeout(() => {
        const result = search.answer(q)
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          {
            id: uid(),
            role: 'assistant',
            content: result.text,
            timestamp: Date.now(),
            actions: result.actions,
            suggestions: result.suggestions,
            products: result.products,
          },
        ])
        setTyping(false)

        // If direct navigation was detected, execute it
        if (result.isNavigation && result.targetPath) {
          executeNavigation(result.targetPath)
          return
        }

        // Answer is generated: Mascot speaks (lip syncing without text above head) for a few seconds!
        setMascotReaction('speaking')
        setHideBubble(true)

        if (speakTimerRef.current) window.clearTimeout(speakTimerRef.current)
        speakTimerRef.current = window.setTimeout(() => {
          setMascotReaction(null)
          setHideBubble(false)
        }, 3000)
      }, 260)
    },
    [search, typing, executeNavigation]
  )

  // Clear conversation
  const handleClear = () => {
    const fresh: ChatMessage[] = [
      {
        id: 'welcome',
        role: 'assistant',
        content: welcomeMessage,
        timestamp: Date.now(),
        suggestions: (knowledge.assistant?.quickSuggestions ?? []).map(
          (s) => s.label
        ),
      },
    ]
    setMessages(fresh)
    if (persist) adapter.save(storageKey, fresh)
  }

  // Handle trigger click
  const handleTriggerClick = () => {
    setOpen((prev: boolean) => !prev)
  }

  const isMascotMode =
    !triggerElement && !triggerImage && mascot?.enabled !== false

  const themeVars = buildThemeVariables(theme)

  // Calculate dynamic bottom positioning for chat box above mascot
  const mascotSize = isMobile ? mascot?.mobileSize ?? 84 : mascot?.size ?? 140
  const mascotBottom = isMobile
    ? mascot?.mobileBottom ?? DEFAULT_THEME.mobileBottom
    : mascot?.desktopBottom ?? DEFAULT_THEME.desktopBottom
  const chatBottomOffset = mascotBottom + mascotSize + 14

  return (
    <div
      ref={botContainerRef}
      className={`wb-root-container ${className}`}
      style={{
        ...themeVars,
        '--wb-chat-bottom-desktop': `${chatBottomOffset}px`,
        '--wb-chat-bottom-mobile': `${mascotBottom + mascotSize + 10}px`,
        ...style,
      } as React.CSSProperties}
    >
      {/* 1. The Chat Box (Positioned directly above the mascot or trigger) */}
      <ChatBox
        open={open}
        onClose={() => setOpen(false)}
        onClear={handleClear}
        messages={messages}
        typing={typing}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onAction={handleAction}
        title={theme?.headerTitle ?? knowledge.assistant?.name ?? 'Website Assistant'}
        subtitle={theme?.headerSubtitle ?? 'Online & ready to help'}
        avatar={theme?.headerAvatar}
        placeholder={
          typeof knowledge.assistant?.placeholder === 'string'
            ? knowledge.assistant.placeholder
            : 'Ask me anything...'
        }
        footer={footer}
        theme={theme}
      />

      {/* 2. The Trigger (Mode A: Animated Mascot | Mode B: Custom Element / Image) */}
      <div className="wb-trigger-anchor">
        {isMascotMode ? (
          /* Mode A: Mascot with 12 reactions, idle nudge, and cursor tracking */
          <Mascot
            directions={mascot?.directions}
            reactions={mascot?.reactions}
            size={mascotSize}
            label={mascot?.label ?? knowledge.assistant?.name ?? 'Assistant'}
            activeReaction={mascotReaction}
            hideSpeechBubble={hideBubble}
            idleTimeoutSeconds={mascot?.idleTimeoutSeconds ?? 15}
            idlePhrases={mascot?.idlePhrases}
            idleReaction={mascot?.idleReaction ?? 'hi'}
            onClick={handleTriggerClick}
          />
        ) : (
          /* Mode B: Simple custom image or custom element provided by user */
          <button
            type="button"
            onClick={handleTriggerClick}
            className="wb-custom-trigger"
            aria-label={triggerAriaLabel}
          >
            {triggerElement ? (
              triggerElement
            ) : triggerImage ? (
              <img
                src={triggerImage}
                alt={triggerAriaLabel}
                className="wb-trigger-img"
              />
            ) : triggerIcon ? (
              triggerIcon
            ) : (
              <span className="wb-default-trigger-icon">💬</span>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export default WebsiteBot
