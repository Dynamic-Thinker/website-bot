import type React from 'react'

export type ChatAction =
  | { type: 'navigate'; target: string; label?: string }
  | { type: 'external_link'; url: string; label?: string }
  | { type: 'call'; phone?: string; label?: string }
  | { type: 'whatsapp'; url?: string; label?: string }

export interface KnowledgeProduct {
  id?: string
  name: string
  category?: string
  price?: number
  priceDisplay?: string
  description?: string
  aliases?: string[]
  badge?: string
  image?: string
  [key: string]: unknown
}

export interface KnowledgeFAQ {
  id?: string
  question: string
  answer: string
  aliases?: string[]
}

export interface KnowledgeRoute {
  id?: string
  label: string
  path: string
  aliases?: string[]
}

export interface ChatKnowledge {
  schemaVersion?: string
  knowledgeBase?: { brand?: string; website?: string; [key: string]: unknown }
  assistant?: {
    name?: string
    role?: string
    persona?: string
    welcomeMessage?: string
    fallback?: string
    fallbackAction?: ChatAction
    quickSuggestions?: Array<{ label: string; action?: ChatAction }>
    [key: string]: unknown
  }
  organization?: Record<string, unknown>
  categories?: Array<Record<string, unknown>>
  products?: KnowledgeProduct[]
  faqs?: KnowledgeFAQ[]
  conversationIntents?: Array<{
    id?: string
    examples?: string[]
    answer: string
    suggestions?: string[]
    action?: ChatAction
  }>
  navigation?: { routes?: KnowledgeRoute[]; [key: string]: unknown }
  pages?: Array<Record<string, unknown>>
  generalKnowledge?: Array<Record<string, unknown>>
  responsePolicies?: Record<string, unknown>
  [key: string]: unknown
}

export interface ChatMessage {
  id: string
  role: 'assistant' | 'user'
  content: string
  timestamp: number
  actions?: ChatAction[]
  suggestions?: string[]
  products?: KnowledgeProduct[]
}

export interface ChatStorage {
  load: (key: string) => ChatMessage[] | null
  save: (key: string, messages: ChatMessage[]) => void
  clear: (key: string) => void
}

export const SPRITE_REACTIONS = [
  'blink',
  'heart',
  'sparkle',
  'surprised',
  'wink',
  'bashful',
  'sleepy',
  'dizzy',
  'delighted',
] as const

export const NEW_REACTIONS = [
  'hi',
  'thinking',
  'speaking',
] as const

export const ALL_REACTIONS = [
  ...SPRITE_REACTIONS,
  ...NEW_REACTIONS,
] as const

export type SpriteReaction = (typeof SPRITE_REACTIONS)[number]
export type NewReaction = (typeof NEW_REACTIONS)[number]
export type MascotReaction = (typeof ALL_REACTIONS)[number]

export interface BotThemeConfig {
  primaryColor?: string
  primaryTextColor?: string
  backgroundColor?: string
  textColor?: string
  headerBackground?: string
  headerTextColor?: string
  headerTitle?: string
  headerSubtitle?: string
  headerAvatar?: React.ReactNode | string
  userBubbleBackground?: string
  userBubbleTextColor?: string
  botBubbleBackground?: string
  botBubbleTextColor?: string
  inputBackground?: string
  inputTextColor?: string
  inputBorderColor?: string
  inputPlaceholderColor?: string
  sendButtonBackground?: string
  sendButtonTextColor?: string
  borderRadius?: string | number
  fontFamily?: string
  boxShadow?: string
  desktopWidth?: string | number
  desktopHeight?: string | number
  mobileWidth?: string | number
  mobileHeight?: string | number
  desktopBottom?: number
  mobileBottom?: number
  zIndex?: number
}

export interface MascotConfig {
  enabled?: boolean
  directions?: string
  reactions?: string
  size?: number
  mobileSize?: number
  label?: string
  desktopRight?: number
  mobileRight?: number
  desktopBottom?: number
  mobileBottom?: number
  idleTimeoutSeconds?: number
  idlePhrases?: string[]
  idleReaction?: MascotReaction
  onReactionChange?: (reaction: MascotReaction | null) => void
}

export interface WebsiteBotProps {
  knowledge: ChatKnowledge
  assistantId?: string
  persist?: boolean
  storage?: ChatStorage
  onNavigate?: (path: string) => void
  className?: string
  style?: React.CSSProperties
  defaultOpen?: boolean
  theme?: BotThemeConfig
  triggerElement?: React.ReactNode
  triggerImage?: string
  triggerIcon?: React.ReactNode
  triggerAriaLabel?: string
  mascot?: MascotConfig
  footer?: React.ReactNode
}
