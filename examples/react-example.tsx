import React from 'react'
import { WebsiteBot, triggerMascotReaction } from 'website-bot'
import knowledge from './generic-knowledge.example.json'

// 1. Standard Usage with Animated Mascot
export function MascotBotExample() {
  return (
    <WebsiteBot
      knowledge={knowledge}
      assistantId="my-brand"
      mascot={{
        enabled: true,
        directions: '/mascots/chef-directions.webp',
        reactions: '/mascots/chef-reactions.webp',
        size: 140,
        mobileSize: 84,
        idleTimeoutSeconds: 15,
        idlePhrases: [
          'Looking for our menu? 👨‍🍳',
          'Need help finding a dish?',
          'Ask me anything!',
        ],
      }}
      theme={{
        primaryColor: '#015de4',
        headerTitle: 'Chef Assistant',
        headerSubtitle: 'Live & ready to help',
      }}
      onNavigate={(path) => {
        console.log('Navigating to:', path)
      }}
    />
  )
}

// 2. Custom Trigger Usage (with simple image or custom button element)
export function CustomTriggerBotExample() {
  return (
    <WebsiteBot
      knowledge={knowledge}
      assistantId="my-brand-custom"
      triggerImage="/assets/chat-avatar.png"
      theme={{
        primaryColor: '#10b981',
        borderRadius: 24,
        headerTitle: 'Support Bot',
      }}
    />
  )
}

// 3. Programmatic Triggering from Anywhere
export function ExternalTriggerButton() {
  return (
    <button
      onClick={() => {
        triggerMascotReaction('hi', { text: 'Welcome!' })
      }}
    >
      Say Hi with Mascot
    </button>
  )
}
