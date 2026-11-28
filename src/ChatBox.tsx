import React, { useEffect, useRef } from 'react'
import type { ChatAction, ChatMessage, BotThemeConfig } from './types'

export interface ChatBoxProps {
  open: boolean
  onClose: () => void
  onClear: () => void
  messages: ChatMessage[]
  typing: boolean
  input: string
  onInputChange: (val: string) => void
  onSend: (text: string) => void
  onAction: (action: ChatAction) => void
  title?: string
  subtitle?: string
  avatar?: React.ReactNode
  placeholder?: string
  footer?: React.ReactNode
  theme?: BotThemeConfig
  className?: string
  style?: React.CSSProperties
}

export function ChatBox({
  open,
  onClose,
  onClear,
  messages,
  typing,
  input,
  onInputChange,
  onSend,
  onAction,
  title = 'Website Assistant',
  subtitle = 'Online & ready to help',
  avatar,
  placeholder = 'Ask me anything...',
  footer,
  className = '',
  style,
}: ChatBoxProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        listRef.current?.scrollTo({
          top: listRef.current.scrollHeight,
          behavior: 'smooth',
        })
        inputRef.current?.focus()
      })
    }
  }, [open, messages, typing])

  if (!open) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSend(input)
  }

  const formatInline = (text: string) => {
    return text.split(/(\*\*[^*]+\*\*)/g).map((segment, idx) => {
      if (segment.startsWith('**') && segment.endsWith('**')) {
        return <strong key={idx}>{segment.slice(2, -2)}</strong>
      }
      return segment
    })
  }

  const getActionLabel = (a: ChatAction) => {
    if (a.label) return a.label
    switch (a.type) {
      case 'navigate':
        return `Go to ${a.target}`
      case 'call':
        return 'Call us'
      case 'whatsapp':
        return 'WhatsApp'
      case 'external_link':
        return 'Open link'
    }
  }

  return (
    <section
      className={`wb-chat-panel ${className}`}
      role="dialog"
      aria-label={`${title} chat window`}
      style={style}
    >
      {/* Header */}
      <header className="wb-chat-header">
        <div className="wb-header-info">
          <div className="wb-header-avatar">
            {avatar ?? <span className="wb-default-avatar">💬</span>}
          </div>
          <div className="wb-header-titles">
            <strong className="wb-title">{title}</strong>
            <span className="wb-subtitle">
              <span className="wb-online-dot" />
              {subtitle}
            </span>
          </div>
        </div>

        <div className="wb-header-controls">
          <button
            type="button"
            className="wb-icon-btn"
            onClick={onClear}
            title="Clear conversation"
            aria-label="Clear conversation history"
          >
            ↺
          </button>
          <button
            type="button"
            className="wb-icon-btn wb-close-btn"
            onClick={onClose}
            title="Close chat"
            aria-label="Close chat window"
          >
            ✕
          </button>
        </div>
      </header>

      {/* Messages Scroll Area */}
      <div className="wb-chat-messages" ref={listRef} aria-live="polite">
        {messages.map((m) => (
          <div className={`wb-msg-wrapper wb-${m.role}`} key={m.id}>
            {/* Bubble */}
            <div className="wb-msg-bubble">
              {m.content.split('\n').map((line, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <br />}
                  {formatInline(line)}
                </React.Fragment>
              ))}
            </div>

            {/* Product Cards */}
            {!!m.products?.length && (
              <div className="wb-products-grid">
                {m.products.map((p, idx) => (
                  <div className="wb-product-card" key={p.id ?? `${p.name}-${idx}`}>
                    <div className="wb-product-header">
                      <span className="wb-product-name">{p.name}</span>
                      <span className="wb-product-price">
                        {p.priceDisplay ?? (p.price != null ? `₹${p.price}` : '')}
                      </span>
                    </div>
                    {p.description && (
                      <p className="wb-product-desc">{p.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            {!!m.actions?.length && (
              <div className="wb-actions-row">
                {m.actions.map((act, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="wb-action-btn"
                    onClick={() => onAction(act)}
                  >
                    <span>{getActionLabel(act)}</span>
                    <span className="wb-action-arrow">→</span>
                  </button>
                ))}
              </div>
            )}

            {/* Suggestions */}
            {!!m.suggestions?.length && (
              <div className="wb-suggestions-row">
                {m.suggestions.map((s, idx) => (
                  <button
                    key={`${s}-${idx}`}
                    type="button"
                    className="wb-suggestion-chip"
                    onClick={() => onSend(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {typing && (
          <div className="wb-msg-wrapper wb-assistant">
            <div className="wb-msg-bubble wb-typing-bubble">
              <span className="wb-dot" />
              <span className="wb-dot" />
              <span className="wb-dot" />
            </div>
          </div>
        )}
      </div>

      {/* Input Row */}
      <form className="wb-input-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="wb-input-field"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Type your message"
        />
        <button
          type="submit"
          className="wb-send-btn"
          disabled={!input.trim() || typing}
          aria-label="Send message"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </form>

      {/* Footer */}
      {footer && <footer className="wb-chat-footer">{footer}</footer>}
    </section>
  )
}
