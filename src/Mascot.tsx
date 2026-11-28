import React, { useEffect, useRef, useState, useCallback } from 'react'
import type { MascotReaction } from './types'
import { ALL_REACTIONS, SPRITE_REACTIONS } from './types'
import { DEFAULT_HI_PALM, DEFAULT_THINKING_PALM } from './palms'

export const DIRECTIONS = [
  'up-left',
  'up',
  'up-right',
  'left',
  'center',
  'right',
  'down-left',
  'down',
  'down-right',
] as const

export type Direction = (typeof DIRECTIONS)[number]

const CLOCKWISE: Direction[] = [
  'right',
  'down-right',
  'down',
  'down-left',
  'left',
  'up-left',
  'up',
  'up-right',
]

const SECTOR = (Math.PI * 2) / CLOCKWISE.length
const HYSTERESIS = 0.12
const DEAD_ZONE = 65

const SQUASH_MS = 380
const DIZZY_AFTER = 4
const DIZZY_WINDOW = 1600
const DIZZY_END = 1400

const SQUASH: Keyframe[] = [
  { transform: 'scale(1, 1)', easing: 'ease-in' },
  { transform: 'scale(1.10, 0.86)', offset: 0.18, easing: 'ease-out' },
  { transform: 'scale(0.95, 1.08)', offset: 0.45, easing: 'ease-in-out' },
  { transform: 'scale(1.03, 0.97)', offset: 0.72, easing: 'ease-in-out' },
  { transform: 'scale(1, 1)' },
]

function cell(index: number): React.CSSProperties {
  return { backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%` }
}

function wrap(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

const layer: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  backgroundSize: '300% 300%',
  backgroundRepeat: 'no-repeat',
}

export interface MascotProps {
  directions?: string
  reactions?: string
  size?: number
  className?: string
  label?: string
  activeReaction?: MascotReaction | null
  customText?: string
  hideSpeechBubble?: boolean
  defaultDuration?: number
  idleTimeoutSeconds?: number
  idlePhrases?: string[]
  idleReaction?: MascotReaction
  onReactionChange?: (reaction: MascotReaction | null) => void
  onClick?: () => void
}

export function Mascot({
  directions = '/mascots/chef-directions.webp',
  reactions = '/mascots/chef-reactions.webp',
  size = 140,
  className = '',
  label = 'website mascot',
  activeReaction: controlledReaction,
  customText: controlledText,
  hideSpeechBubble = false,
  defaultDuration = 2400,
  idleTimeoutSeconds = 15,
  idlePhrases = [
    'Need any help? 👋',
    'Looking for something?',
    'Ask me anything!',
    'I am right here to help!',
  ],
  idleReaction = 'hi',
  onReactionChange,
  onClick,
}: MascotProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const squashRef = useRef<HTMLSpanElement>(null)
  const timersRef = useRef<number[]>([])
  const boopsRef = useRef({ count: 0, at: 0, cycleIndex: 0 })
  const idleTimerRef = useRef<number | null>(null)

  const [direction, setDirection] = useState<Direction>('center')
  const [internalReaction, setInternalReaction] = useState<MascotReaction | null>(null)
  const [bubbleText, setBubbleText] = useState<string | null>(null)
  const [isIdle, setIsIdle] = useState(false)

  const currentReaction =
    controlledReaction !== undefined ? controlledReaction : internalReaction
  const effectiveText = controlledText ?? bubbleText

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }, [])

  const triggerReaction = useCallback(
    (
      targetReaction: MascotReaction,
      durationMs: number = defaultDuration,
      text?: string
    ) => {
      clearAllTimers()
      setInternalReaction(targetReaction)
      setBubbleText(text ?? null)
      onReactionChange?.(targetReaction)

      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        squashRef.current?.animate(SQUASH, { duration: SQUASH_MS, easing: 'linear' })
      }

      if (durationMs > 0 && durationMs < 999999) {
        const timer = window.setTimeout(() => {
          setInternalReaction(null)
          setBubbleText(null)
          onReactionChange?.(null)
        }, durationMs)
        timersRef.current.push(timer)
      }
    },
    [clearAllTimers, defaultDuration, onReactionChange]
  )

  // Listen to custom window events
  useEffect(() => {
    const handleCustomReaction = (e: Event) => {
      const customEvent = e as CustomEvent<{
        reaction: MascotReaction
        duration?: number
        text?: string
      }>
      if (!customEvent.detail?.reaction) return
      triggerReaction(
        customEvent.detail.reaction,
        customEvent.detail.duration ?? defaultDuration,
        customEvent.detail.text
      )
    }

    window.addEventListener('mascot:react', handleCustomReaction)
    window.addEventListener('mascot:reaction', handleCustomReaction)

    return () => {
      window.removeEventListener('mascot:react', handleCustomReaction)
      window.removeEventListener('mascot:reaction', handleCustomReaction)
    }
  }, [triggerReaction, defaultDuration])

  // Idle movement detection
  useEffect(() => {
    if (idleTimeoutSeconds <= 0) return

    const resetIdle = () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current)
      if (isIdle) {
        setIsIdle(false)
        setInternalReaction(null)
        setBubbleText(null)
        onReactionChange?.(null)
      }
      idleTimerRef.current = window.setTimeout(() => {
        setIsIdle(true)
        const phrase =
          idlePhrases[Math.floor(Math.random() * idlePhrases.length)]
        triggerReaction(idleReaction, 4000, phrase)
      }, idleTimeoutSeconds * 1000)
    }

    const events = ['pointermove', 'keydown', 'scroll', 'touchstart']
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }))
    resetIdle()

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current)
      events.forEach((ev) => window.removeEventListener(ev, resetIdle))
    }
  }, [idleTimeoutSeconds, idlePhrases, idleReaction, triggerReaction, isIdle, onReactionChange])

  // Cursor tracking
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return
    }

    let sector = -1
    let pointer: { x: number; y: number } | null = null

    const aim = () => {
      const button = buttonRef.current
      if (!button || !pointer || isIdle) return

      const box = button.getBoundingClientRect()
      const dx = pointer.x - (box.left + box.width / 2)
      const dy = pointer.y - (box.top + box.height / 2)

      if (Math.hypot(dx, dy) < DEAD_ZONE) {
        sector = -1
        setDirection('center')
        return
      }

      const angle = Math.atan2(dy, dx)
      if (
        sector !== -1 &&
        Math.abs(wrap(angle - sector * SECTOR)) < SECTOR / 2 + HYSTERESIS
      ) {
        return
      }

      sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length
      setDirection(CLOCKWISE[sector])
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY }
      aim()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', aim, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', aim)
    }
  }, [isIdle])

  useEffect(() => {
    return () => clearAllTimers()
  }, [clearAllTimers])

  // Mascot Click: Cycle reactions, squash, and notify parent
  const handleMascotClick = () => {
    clearAllTimers()

    const now = Date.now()
    const boops = boopsRef.current

    boops.count = now - boops.at < DIZZY_WINDOW ? boops.count + 1 : 1
    boops.at = now

    if (boops.count >= DIZZY_AFTER) {
      boops.count = 0
      triggerReaction('dizzy', DIZZY_END)
    } else {
      const nextReaction = ALL_REACTIONS[boops.cycleIndex % ALL_REACTIONS.length]
      boops.cycleIndex = (boops.cycleIndex + 1) % ALL_REACTIONS.length
      const duration =
        nextReaction === 'hi' ||
        nextReaction === 'thinking' ||
        nextReaction === 'speaking'
          ? 2800
          : defaultDuration
      triggerReaction(nextReaction, duration)
    }

    onClick?.()
  }

  const isSprite =
    currentReaction !== null &&
    (SPRITE_REACTIONS as readonly string[]).includes(currentReaction)
  let spriteIndex = 0
  if (isSprite) {
    spriteIndex = SPRITE_REACTIONS.indexOf(currentReaction as (typeof SPRITE_REACTIONS)[number])
  } else if (currentReaction === 'hi' || currentReaction === 'speaking') {
    spriteIndex = SPRITE_REACTIONS.indexOf('delighted')
  } else if (currentReaction === 'thinking') {
    spriteIndex = SPRITE_REACTIONS.indexOf('blink')
  }

  const directionIndex = DIRECTIONS.indexOf(direction)

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleMascotClick}
      aria-label={`Interact with ${label}`}
      className={`wb-mascot-btn ${className}`}
      style={{
        position: 'relative',
        display: 'block',
        flexShrink: 0,
        width: size,
        height: size,
        padding: 0,
        border: 0,
        background: 'transparent',
        appearance: 'none',
        cursor: 'pointer',
        userSelect: 'none',
        touchAction: 'manipulation',
      }}
    >
      <span
        ref={squashRef}
        style={{
          position: 'relative',
          display: 'block',
          width: '100%',
          height: '100%',
          transformOrigin: '50% 78%',
        }}
      >
        {/* Layer 1: Direction Tracking (when no reaction active, or when thinking looking up-right) */}
        <span
          style={{
            ...layer,
            backgroundImage: `url(${directions})`,
            ...cell(currentReaction === 'thinking' ? 2 : directionIndex),
            opacity: currentReaction && currentReaction !== 'thinking' ? 0 : 1,
            transition: 'opacity 0.15s ease',
          }}
        />

        {/* Layer 2: Atlas Expression Layer */}
        <span
          style={{
            ...layer,
            backgroundImage: `url(${reactions})`,
            ...cell(spriteIndex),
            opacity: currentReaction && currentReaction !== 'thinking' ? 1 : 0,
            transition: 'opacity 0.15s ease',
          }}
        />

        {/* Reaction: "hi" (4-fingered waving cartoon palm + speech bubble) */}
        {currentReaction === 'hi' && (
          <>
            <div
              className="wb-hi-palm"
              style={{
                position: 'absolute',
                top: '25%',
                right: '-1%',
                width: '32%',
                height: '34%',
                transformOrigin: '40% 90%',
                pointerEvents: 'none',
                zIndex: 15,
              }}
            >
              <img
                src={DEFAULT_HI_PALM}
                alt="Waving Palm"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.14))',
                }}
              />
            </div>

            {!hideSpeechBubble && (
              <div
                className="wb-speech-bubble"
                style={{
                  position: 'absolute',
                  top: size > 100 ? '-30px' : '-22px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 30,
                  pointerEvents: 'none',
                }}
              >
                <div className="wb-bubble-content">
                  <span>{effectiveText || 'Hi!'}</span>
                  <span style={{ fontSize: size > 100 ? '14px' : '11px' }}>👋</span>
                  <div className="wb-bubble-tail" />
                </div>
              </div>
            )}
          </>
        )}

        {/* Reaction: "thinking" (Noto chin-resting palm + thought bubble) */}
        {currentReaction === 'thinking' && (
          <>
            <div
              className="wb-think-palm"
              style={{
                position: 'absolute',
                top: '55%',
                left: '26%',
                width: '34%',
                height: '33%',
                transformOrigin: '30% 85%',
                pointerEvents: 'none',
                zIndex: 15,
              }}
            >
              <img
                src={DEFAULT_THINKING_PALM}
                alt="Thinking Hand"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.14))',
                }}
              />
            </div>

            {!hideSpeechBubble && (
              <div
                className="wb-thought-cloud"
                style={{
                  position: 'absolute',
                  top: size > 100 ? '-42px' : '-32px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 30,
                  pointerEvents: 'none',
                }}
              >
                <div className="wb-cloud-content">
                  {effectiveText ? (
                    <span>{effectiveText}</span>
                  ) : (
                    <div className="wb-loading-dots">
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                </div>
                <div className="wb-cloud-circle-1" />
                <div className="wb-cloud-circle-2" />
              </div>
            )}
          </>
        )}

        {/* Reaction: "speaking" (Lip sync mouth + speech wave) */}
        {currentReaction === 'speaking' && (
          <>
            <div
              className="wb-mouth-sync"
              style={{
                position: 'absolute',
                top: '59.5%',
                left: '44%',
                width: '12%',
                height: '8%',
                pointerEvents: 'none',
                zIndex: 15,
              }}
            >
              <svg viewBox="0 0 40 25" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                <ellipse cx="20" cy="12" rx="16" ry="10" fill="#6A0C0C" stroke="#1A1A1A" strokeWidth="2.5" />
                <path d="M10 16 C12 11 28 11 30 16 C28 21 12 21 10 16 Z" fill="#F472B6" />
                <path d="M11 6 Q20 10 29 6 Q20 4 11 6 Z" fill="#FFFFFF" />
              </svg>
            </div>

            {!hideSpeechBubble && (
              <div
                className="wb-speech-bubble"
                style={{
                  position: 'absolute',
                  top: size > 100 ? '-32px' : '-24px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 30,
                  pointerEvents: 'none',
                }}
              >
                <div className="wb-bubble-content">
                  {effectiveText ? (
                    <span>{effectiveText}</span>
                  ) : (
                    <div className="wb-sound-waves">
                      <span style={{ fontSize: size > 100 ? '13px' : '11px' }}>💬</span>
                      <div className="wb-sound-bars">
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  )}
                  <div className="wb-bubble-tail" />
                </div>
              </div>
            )}
          </>
        )}
      </span>
    </button>
  )
}
