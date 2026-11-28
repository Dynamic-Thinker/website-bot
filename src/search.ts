import Fuse from 'fuse.js'
import type { ChatKnowledge, ChatAction, KnowledgeProduct } from './types'

export interface SearchDoc {
  kind: 'faq' | 'product' | 'intent' | 'route' | 'organization' | 'general'
  title: string
  text: string
  aliases: string[]
  answer?: string
  action?: ChatAction
  product?: KnowledgeProduct
  suggestions?: string[]
}

export interface ChatAnswer {
  text: string
  actions?: ChatAction[]
  suggestions?: string[]
  products?: KnowledgeProduct[]
  isNavigation?: boolean
  targetPath?: string
}

const normalize = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}₹$€£]+/gu, ' ').trim()

export function createKnowledgeSearch(knowledge: ChatKnowledge) {
  const docs: SearchDoc[] = []

  // 1. FAQs
  for (const f of knowledge.faqs ?? []) {
    docs.push({
      kind: 'faq',
      title: f.question,
      text: f.answer,
      aliases: f.aliases ?? [],
      answer: f.answer,
    })
  }

  // 2. Categories
  for (const c of knowledge.categories ?? []) {
    const title = String(c.title ?? c.name ?? 'Category')
    const text = [c.title, c.tagline, c.description, c.startingPrice]
      .filter(Boolean)
      .join(' ')
    const aliases = [String(c.slug ?? ''), String(c.id ?? '')].filter(Boolean)
    const answer = [
      c.title,
      c.description,
      c.startingPrice ? `Starting at ${c.startingPrice}` : '',
    ]
      .filter(Boolean)
      .join(' — ')
    docs.push({ kind: 'general', title, text, aliases, answer })
  }

  // 3. Products / Menu items
  for (const p of knowledge.products ?? []) {
    docs.push({
      kind: 'product',
      title: p.name,
      text: [p.name, p.category, p.description, p.priceDisplay, p.badge]
        .filter(Boolean)
        .join(' '),
      aliases: p.aliases ?? [],
      product: p,
    })
  }

  // 4. Conversation Intents
  for (const i of knowledge.conversationIntents ?? []) {
    docs.push({
      kind: 'intent',
      title: i.id ?? 'intent',
      text: [i.id, ...(i.examples ?? []), i.answer].filter(Boolean).join(' '),
      aliases: i.examples ?? [],
      answer: i.answer,
      suggestions: i.suggestions,
      action: i.action,
    })
  }

  // 5. Navigation routes
  for (const r of knowledge.navigation?.routes ?? []) {
    docs.push({
      kind: 'route',
      title: r.label,
      text: [r.label, r.path, ...(r.aliases ?? [])].join(' '),
      aliases: r.aliases ?? [],
      action: { type: 'navigate', target: r.path, label: `Open ${r.label}` },
    })
  }

  // 6. Organization details
  const o = (knowledge.organization ?? {}) as Record<string, unknown>
  const facts: [string, unknown][] = [
    ['Store address', o.address],
    ['Nearby landmark', o.landmark],
    [
      'Opening hours',
      typeof o.hours === 'string'
        ? o.hours
        : (o.hours as Record<string, unknown>)?.display,
    ],
    ['Phone number', Array.isArray(o.phones) ? o.phones.join(' ') : o.phones],
    ['Allergen information', o.allergenNote],
    ['Dietary information', o.vegEggNote],
    ['Payment options', o.paymentNote],
    ['Parking', (o.amenities as Record<string, unknown>)?.parking],
    ['Wi-Fi', (o.amenities as Record<string, unknown>)?.wifi],
    ['Price information', o.inStorePriceNote],
    ['Delivery information', o.deliveryNote],
    [
      'Party and bulk orders',
      typeof o.partyOrders === 'string'
        ? o.partyOrders
        : JSON.stringify(o.partyOrders),
    ],
  ]

  for (const [title, value] of facts) {
    if (value) {
      docs.push({
        kind: 'organization',
        title,
        text: String(value),
        aliases: [],
        answer: String(value),
      })
    }
  }

  // 7. General Knowledge
  for (const g of knowledge.generalKnowledge ?? []) {
    const title = String(g.title ?? g.topic ?? 'Information')
    const aliases = (g.aliases as string[]) ?? []
    const answer = String(g.answer ?? g.content ?? '')
    docs.push({
      kind: 'general',
      title,
      text: JSON.stringify(g),
      aliases,
      answer,
    })
  }

  const fuse = new Fuse(docs, {
    includeScore: true,
    threshold: 0.42,
    ignoreLocation: true,
    minMatchCharLength: 2,
    keys: [
      { name: 'title', weight: 0.44 },
      { name: 'aliases', weight: 0.34 },
      { name: 'text', weight: 0.22 },
    ],
  })

  function answer(query: string): ChatAnswer {
    const q = normalize(query)
    if (!q) {
      return {
        text: knowledge.assistant?.fallback ?? 'Please enter a question or topic.',
      }
    }

    // Direct intent matching
    const exactIntent = (knowledge.conversationIntents ?? []).find((intent) =>
      (intent.examples ?? []).some((ex) => normalize(ex) === q)
    )
    if (exactIntent) {
      const isNav = exactIntent.action?.type === 'navigate'
      const navTarget =
        exactIntent.action && exactIntent.action.type === 'navigate'
          ? exactIntent.action.target
          : undefined
      return {
        text: exactIntent.answer,
        suggestions: exactIntent.suggestions,
        actions: exactIntent.action ? [exactIntent.action] : undefined,
        isNavigation: isNav,
        targetPath: navTarget,
      }
    }

    // Direct navigation phrase check (e.g. "go to menu", "show waffles", "open about")
    const matchedRoute = (knowledge.navigation?.routes ?? []).find((r) => {
      const cleanLabel = normalize(r.label)
      const cleanPath = normalize(r.path)
      const aliases = (r.aliases ?? []).map(normalize)
      return (
        q === cleanLabel ||
        q === `open ${cleanLabel}` ||
        q === `go to ${cleanLabel}` ||
        q === cleanPath ||
        aliases.some((a) => q === a || q === `go to ${a}` || q === `open ${a}`)
      )
    })
    if (matchedRoute) {
      return {
        text: `Taking you to **${matchedRoute.label}** now!`,
        actions: [
          {
            type: 'navigate',
            target: matchedRoute.path,
            label: `Open ${matchedRoute.label}`,
          },
        ],
        isNavigation: true,
        targetPath: matchedRoute.path,
      }
    }

    // Fuzzy search
    const hits = fuse.search(query).filter((hit: { score?: number }) => (hit.score ?? 1) < 0.38)
    if (!hits.length) {
      return {
        text:
          knowledge.assistant?.fallback ??
          'I could not find exact details in the knowledge base, but I am here to help with our menu, timings, and location.',
        actions: knowledge.assistant?.fallbackAction
          ? [knowledge.assistant.fallbackAction]
          : undefined,
        suggestions: (knowledge.assistant?.quickSuggestions ?? []).map(
          (s) => s.label
        ),
      }
    }

    const doc = hits[0].item

    if (doc.kind === 'route' && doc.action) {
      const targetPath = doc.action.type === 'navigate' ? doc.action.target : undefined
      return {
        text: `I can take you to **${doc.title}**.`,
        actions: [doc.action],
        isNavigation: true,
        targetPath,
      }
    }

    if (doc.kind === 'product' && doc.product) {
      const relatedProducts = hits
        .filter((h: { item: SearchDoc; score?: number }) => h.item.kind === 'product' && (h.score ?? 1) < 0.34)
        .slice(0, 5)
        .map((h: { item: SearchDoc }) => h.item.product!)
      const products: KnowledgeProduct[] =
        relatedProducts.length > 0 ? relatedProducts : [doc.product]
      const text =
        products.length > 1
          ? `Here are the matching items from our menu:\n${products
              .map(
                (p: KnowledgeProduct) =>
                  `• **${p.name}** — ${
                    p.priceDisplay ?? (p.price != null ? `₹${p.price}` : '')
                  }`
              )
              .join('\n')}\n\nAsk me for ingredients or special flavors!`
          : `**${doc.product.name}**${
              doc.product.priceDisplay
                ? ` — ${doc.product.priceDisplay}`
                : doc.product.price != null
                ? ` — ₹${doc.product.price}`
                : ''
            }\n${doc.product.description ?? ''}`

      const categoryRoute = (knowledge.navigation?.routes ?? []).find(
        (r) => r.id === doc.product?.category
      )
      return {
        text,
        products,
        actions: categoryRoute
          ? [
              {
                type: 'navigate',
                target: categoryRoute.path,
                label: `View ${categoryRoute.label}`,
              },
            ]
          : undefined,
      }
    }

    if (doc.answer) {
      return {
        text: doc.answer,
        suggestions: doc.suggestions,
        actions: doc.action ? [doc.action] : undefined,
      }
    }

    return {
      text: knowledge.assistant?.fallback ?? 'Here is what I found for you.',
    }
  }

  return { answer, docs }
}
