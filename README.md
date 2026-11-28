# website-bot

Universal interactive website chatbot library with an animated cursor-following mascot or custom trigger, fuzzy knowledge retrieval, customizable UI, and automatic navigation.

---

## Highlights

- **Dual-Mode Launcher**:
  - **Mascot Mode**: Interactive character that watches your cursor, reacts with 12 distinct animations and gestures, speaks, thinks, and offers idle prompts.
  - **Custom Element / Image Mode**: Use your own custom image, button, or icon as the floating chat launcher.
- **12 Mascot Reactions & Gestures**:
  - 9 sprite atlas reactions (`blink`, `heart`, `sparkle`, `surprised`, `wink`, `bashful`, `sleepy`, `dizzy`, `delighted`).
  - 3 animated gestures:
    - `hi`: Friendly 4-fingered waving cartoon palm with speech bubble.
    - `thinking`: Noto chin-resting thinker palm with 3-dot animated loading thought bubble.
    - `speaking`: Animated lip-syncing mouth under mustache.
- **Smart Mascot Coordination**:
  - **Generating / Loading**: Mascot automatically switches to `thinking` gesture while querying knowledge or navigating.
  - **Answer Generated**: Mascot triggers `speaking` (lip-syncing mouth) for a few seconds without cluttering speech bubbles over the chat window.
  - **Idle Detection**: When visitor makes no movement for a configurable duration (`idleTimeoutSeconds`), the mascot speaks a friendly prompt above its head.
- **Positioned Cleanly Above Mascot**:
  - Desktop: Chat panel opens directly above the mascot's head with generous breathing room.
  - Mobile: Fully responsive adaptive modal/drawer.
- **Automatic Navigation**:
  - When a user asks to visit a page (or clicks a route action), the bot navigates automatically and preserves chat state across page loads.
- **Completely Customizable**:
  - Customize text colors, background colors, header, bubble styles, fonts, radius, sizing, and avatars via a simple `theme` config.
- **Zero Backend Required**:
  - Client-side fuzzy retrieval powered by **Fuse.js** with isolated browser storage (`localStorage`).

---

## Installation

```bash
npm install website-bot fuse.js
```

---

## Quick Start (React)

```tsx
import { WebsiteBot } from 'website-bot'
import 'website-bot/styles.css'
import knowledge from './chatbot-knowledge.json'

export default function App() {
  return (
    <WebsiteBot
      knowledge={knowledge}
      assistantId="my-brand"
      theme={{
        primaryColor: '#015de4',
        headerTitle: 'Chef Assistant',
        borderRadius: 20,
      }}
    />
  )
}
```

---

## Usage Modes

### Mode A: With Mascot (Default)

Renders the interactive chibi character that tracks the cursor, performs gestures, and opens the chat panel above its head on click:

```tsx
<WebsiteBot
  knowledge={knowledge}
  mascot={{
    enabled: true,
    size: 140,
    mobileSize: 84,
    idleTimeoutSeconds: 15,
    idlePhrases: [
      'Need any help? 👨‍🍳',
      'Looking for our menu?',
      'Ask me anything!',
    ],
  }}
/>
```

### Mode B: Custom Trigger (Image or Element)

Provide a custom image or element to use as the floating launcher button:

```tsx
// Using a custom image:
<WebsiteBot
  knowledge={knowledge}
  triggerImage="/assets/chat-bubble.png"
/>

// Using a custom React element:
<WebsiteBot
  knowledge={knowledge}
  triggerElement={
    <div style={{ padding: '10px 18px', background: '#015de4', color: '#fff', borderRadius: 999 }}>
      💬 Chat with us
    </div>
  }
/>
```

---

## Automatic Page Navigation

Supply an `onNavigate` handler for your router (e.g. React Router, Next.js, or Vite SPA):

```tsx
import { useNavigate } from 'react-router-dom'
import { WebsiteBot } from 'website-bot'

function Shell() {
  const navigate = useNavigate()
  return (
    <WebsiteBot
      knowledge={knowledge}
      onNavigate={navigate}
    />
  )
}
```

When a visitor asks *"Where is your menu?"* or *"Go to waffles"*, the bot:
1. Recognizes the navigation route.
2. Triggers mascot `thinking`.
3. Navigates to `/menu/waffles`.
4. Automatically re-opens the chat box on the new page with the conversation history preserved!

---

## Dynamic Theme Customization

Every visual parameter can be provided through the `theme` object:

```tsx
<WebsiteBot
  knowledge={knowledge}
  theme={{
    primaryColor: '#6366f1',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    headerBackground: '#6366f1',
    headerTextColor: '#ffffff',
    headerTitle: 'Pastry Assistant',
    headerSubtitle: 'Live & baking fresh',
    headerAvatar: '🥐',
    userBubbleBackground: '#6366f1',
    userBubbleTextColor: '#ffffff',
    botBubbleBackground: '#f8fafc',
    botBubbleTextColor: '#1e293b',
    borderRadius: 22,
    desktopWidth: 400,
    desktopHeight: 580,
  }}
/>
```

---

## Programmatic Control

Trigger reactions or toggle the chat window from any script or button:

```ts
import { triggerMascotReaction, openChatbot, closeChatbot, toggleChatbot } from 'website-bot'

// Trigger reactions programmatically
triggerMascotReaction('hi', { text: 'Welcome to our shop!' })
triggerMascotReaction('thinking')
triggerMascotReaction('delighted')

// Control chat visibility
openChatbot()
toggleChatbot()
```

Zero-import DOM events are also supported:

```js
window.dispatchEvent(new CustomEvent('mascot:react', {
  detail: { reaction: 'hi', text: 'Hello!' }
}))
window.dispatchEvent(new Event('website-bot:open'))
window.dispatchEvent(new Event('website-bot:toggle'))
```

---

## Plain HTML / Vanilla JS Usage

Include the script and stylesheet directly on any static or server-rendered HTML page:

```html
<link rel="stylesheet" href="./dist/styles.css" />

<script type="module">
  import { initWebsiteBot } from './dist/index.js'

  initWebsiteBot({
    knowledge: './knowledge.json',
    assistantId: 'my-site',
    theme: {
      primaryColor: '#015de4',
      headerTitle: 'Site Bot',
    },
  })
</script>
```

---

## Knowledge File Structure

A standard JSON knowledge file supports:
- `assistant`: Welcome message, fallback message, quick suggestion chips.
- `products`: Product catalog with names, prices, categories, and descriptions.
- `faqs`: Common questions and answers with aliases.
- `conversationIntents`: Custom intent phrases and predefined replies.
- `navigation.routes`: Website routes and page links for automatic navigation.
- `organization`: Address, opening hours, phone numbers, and amenities.

See `examples/generic-knowledge.example.json` for a complete reference.

---

## All Reactions Reference

| Reaction | Type | Description |
|----------|------|-------------|
| `blink` | sprite | Eyes blink |
| `heart` | sprite | Hearts float above head |
| `sparkle` | sprite | Sparkles burst |
| `surprised` | sprite | Surprised expression |
| `wink` | sprite | One eye winks |
| `bashful` | sprite | Blushing bashful expression |
| `sleepy` | sprite | Sleepy yawn |
| `dizzy` | sprite | Stars/dizzy spin |
| `delighted` | sprite | Big smile & rosy cheeks |
| `hi` | gesture | 4-finger waving palm with speech bubble |
| `thinking` | gesture | Chin-resting palm with animated thought bubble |
| `speaking` | gesture | Lip-syncing mouth animation |

---

## Full API Reference

```ts
// Components
import { WebsiteBot, Mascot, ChatBox } from 'website-bot'

// Programmatic control
import { triggerMascotReaction, openChatbot, closeChatbot, toggleChatbot } from 'website-bot'

// Vanilla JS
import { initWebsiteBot } from 'website-bot'

// Search & storage
import { createKnowledgeSearch, createLocalStorageAdapter, createMemoryStorageAdapter } from 'website-bot'

// Theming
import { buildThemeVariables, DEFAULT_THEME } from 'website-bot'

// Types & constants
import type { WebsiteBotProps, MascotConfig, BotThemeConfig, MascotReaction } from 'website-bot'
import { ALL_REACTIONS, SPRITE_REACTIONS, NEW_REACTIONS } from 'website-bot'
```

---

## Build

```bash
npm install
npm run typecheck
npm run build
```

---

## Publish to npm

```bash
npm install
npm run build
npm login
npm publish
```

## Publish to GitHub

```bash
git init
git add .
git commit -m "Initial release v1.0.0"
git remote add origin https://github.com/<your-username>/website-bot.git
git push -u origin main
```
