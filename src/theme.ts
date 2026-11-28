import type React from 'react'
import type { BotThemeConfig } from './types'

export const DEFAULT_THEME: Required<
  Omit<
    BotThemeConfig,
    'headerAvatar' | 'headerTitle' | 'headerSubtitle'
  >
> = {
  primaryColor: '#015de4',
  primaryTextColor: '#ffffff',
  backgroundColor: '#ffffff',
  textColor: '#1a202c',
  headerBackground: '#015de4',
  headerTextColor: '#ffffff',
  userBubbleBackground: '#015de4',
  userBubbleTextColor: '#ffffff',
  botBubbleBackground: '#f1f5f9',
  botBubbleTextColor: '#0f172a',
  inputBackground: '#ffffff',
  inputTextColor: '#0f172a',
  inputBorderColor: '#e2e8f0',
  inputPlaceholderColor: '#94a3b8',
  sendButtonBackground: '#015de4',
  sendButtonTextColor: '#ffffff',
  borderRadius: '20px',
  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  boxShadow: '0 20px 45px -10px rgba(15, 23, 42, 0.25), 0 8px 16px -4px rgba(15, 23, 42, 0.1)',
  desktopWidth: '380px',
  desktopHeight: '560px',
  mobileWidth: 'calc(100vw - 20px)',
  mobileHeight: 'min(580px, calc(100dvh - 120px))',
  desktopBottom: 168,
  mobileBottom: 98,
  zIndex: 9999,
}

export function buildThemeVariables(theme?: BotThemeConfig): React.CSSProperties {
  const t = { ...DEFAULT_THEME, ...theme }
  const toPx = (val?: string | number) =>
    typeof val === 'number' ? `${val}px` : (val ?? '')

  return {
    '--wb-primary': t.primaryColor,
    '--wb-primary-text': t.primaryTextColor,
    '--wb-bg': t.backgroundColor,
    '--wb-text': t.textColor,
    '--wb-header-bg': t.headerBackground,
    '--wb-header-text': t.headerTextColor,
    '--wb-user-bubble-bg': t.userBubbleBackground,
    '--wb-user-bubble-text': t.userBubbleTextColor,
    '--wb-bot-bubble-bg': t.botBubbleBackground,
    '--wb-bot-bubble-text': t.botBubbleTextColor,
    '--wb-input-bg': t.inputBackground,
    '--wb-input-text': t.inputTextColor,
    '--wb-input-border': t.inputBorderColor,
    '--wb-input-placeholder': t.inputPlaceholderColor,
    '--wb-send-btn-bg': t.sendButtonBackground,
    '--wb-send-btn-text': t.sendButtonTextColor,
    '--wb-radius': toPx(t.borderRadius),
    '--wb-font': t.fontFamily,
    '--wb-shadow': t.boxShadow,
    '--wb-desktop-width': toPx(t.desktopWidth),
    '--wb-desktop-height': toPx(t.desktopHeight),
    '--wb-mobile-width': toPx(t.mobileWidth),
    '--wb-mobile-height': toPx(t.mobileHeight),
    '--wb-desktop-bottom': toPx(t.desktopBottom),
    '--wb-mobile-bottom': toPx(t.mobileBottom),
    '--wb-z-index': t.zIndex,
  } as React.CSSProperties
}
