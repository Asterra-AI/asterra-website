# Asterra family · design brief

Paste this into a new project so it looks and feels like the rest of the family. It is a direction, not a spec: match the feel, adapt the details.

## The feel in one line

Modern, minimal, clean. Big bold headlines, quiet body text, lots of air, light and dark sections in rhythm, and motion that is smooth and physical but never showy. Think owner.com, incident.io, klarna.com, wise.com/platform, chatgpt.com/overview.

## Font

- **Plus Jakarta Sans**, the variable font, weights 400 to 800. Self-host it (Next: `next/font/google`, `Plus_Jakarta_Sans`, `weight: "variable"`, `display: "swap"`).
- Enable `font-feature-settings: "ss01", "cv11"`. Antialiased.
- One family for everything. No serif, no mono except literal code.

## Typography

| Role | Weight | Size | Tracking | Leading |
| --- | --- | --- | --- | --- |
| Hero H1 | 700 | `clamp(2.375rem, 5.4vw, 4.75rem)` | `-0.03em` | 1.05 |
| Big display words | 700 | `clamp(2.75rem, 6.4vw, 5.5rem)` | `-0.03em` | 0.95 |
| Section H2 (large) | 700 | `clamp(2.25rem, 4.6vw, 4rem)` | `-0.03em` | 1.05 |
| Section H2 | 700 | `clamp(2rem, 3.8vw, 3.25rem)` | `-0.03em` | 1.05 |
| Card title | 600 | 18 to 26px | `-0.01em` | tight |
| Body | 400 | 15 to 17px | normal | relaxed |
| Small / meta | 400 to 500 | 13 to 14px | normal | normal |
| Eyebrow label | 500 | 11 to 12px, uppercase | `0.18em` | normal |

Rules: headlines are one short sentence with no period at the end (headings and card titles alike; the line under them keeps its punctuation). One line under a headline, never a paragraph. Use `text-wrap: balance` on headlines. No labels, tags or pills above headlines. Tabular numerals for any figure.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `ink` | `#0B0B0C` | Text on light. Background of dark sections. |
| `ink-2` | `#5C5A55` | Secondary text. |
| `ink-3` | `#8A8780` | Muted text, labels, placeholders. |
| `paper` | `#F7F6F3` | Off-white surfaces, mobile sheets, soft cards. |
| `white` | `#FFFFFF` | Default page background. |
| `hairline` | `rgb(11 11 12 / 0.08)` | 1px dividers and rings. |
| `brand` | `#FF5634` | The orange from the logo. One use at a time, on the thing you most want pressed (the hero's "Hear it answer" button, with warm off-white text and a faint glow behind it). Never a dot or a large surface. |

On dark sections: white text, `white/70` for lines, `white/45` for meta, `white/10` for hairlines.

Colour is restraint. Most of a page is ink on white. Dark sections appear for rhythm (every third or fourth section). Colour from content (a status, a category) is allowed in small doses. No decorative gradients, no random colour washes. If a soft tint is used, it comes from something meaningful (the thing the user picked) and sits behind glass.

## Shape

- Corners are rounded rectangles, never pills. Radius scales with height: 14px at 36px tall, 16px at 44px, 18px at 48px, 26px for a 64px bar, 28px for cards, 32px for large panels.
- Buttons: primary is solid ink with white text; secondary is `ink/6` fill; on photos or dark, a glass or white button.
- Dividers are 1px hairlines, not borders with weight.
- Shadows are soft and far: `0 1px 2px rgb(11 11 12 / 0.06), 0 8px 24px -12px rgb(11 11 12 / 0.16)` for cards; `0 24px 80px -24px rgb(11 11 12 / 0.28)` for floating panels.

## Glass

Used for headers once scrolled, for bars and cards over imagery or colour, and for pickers.

- Light glass (over light): `background: rgb(255 255 255 / 0.72)`, `backdrop-filter: saturate(1.6) blur(20px)`.
- Frosted glass (over photo or colour): fill `rgb(255 255 255 / 0.13) to 0.03` top to bottom, `backdrop-filter: blur(28px) saturate(1.3) brightness(0.98)`, a 1px edge drawn as a gradient (brighter top-left, fading out) rather than a flat white border, a faint inner top highlight.
- Glass needs something behind it to blur. On a plain white page, put a soft colour pool or image behind it or it reads flat.
- Tailwind v4 trap: write `backdrop-filter` through a custom property or the compiler emits only the prefixed form.

## Layout

- Content container 1320px, side gutters 20px on phones, 32px tablet, 40px desktop.
- Sections breathe: 96px to 144px vertical padding on desktop. Headlines centred by default; left-aligned when the section is editorial or two-column.
- Header: 72px, transparent over a hero, glass once scrolled. Logo left, links centred, one CTA right. Mega menus are white rounded panels with icon plus label groups on the left and image cards on the right.
- Mobile under 1024px: hamburger to a full-screen off-white sheet, accordions, a fixed full-width CTA at the bottom.
- Work at phone width first. No horizontal page scroll, ever.

## Motion

Use Motion (`motion/react`) for anything that moves. CSS transitions only for colour and shadow.

- Springs, not beziers. Presets: hover `stiffness 340, damping 20, mass 0.8`; press `600, 32, 0.6`; slide and resize `420, 34, 0.8`; a slow glide `170, 26, 1`.
- Hover: scale to 1.02 or 1.03, or lift 2px. Press: scale 0.98. Nothing larger.
- Entrances: fade plus a 20 to 30px rise over about 0.8s, once, when 50% in view.
- Scroll-driven sections are welcome (Apple-style) when they tell a story: things darken as they near the centre, catch, then release. Keep them scrubbable and never pin for more than two viewports.
- Moving between states: cross-fade content at a fixed width while the container springs to its new size, so nothing reflows mid-animation.
- Every animation respects `prefers-reduced-motion` (wrap the app in `MotionConfig reducedMotion="user"` and stop autoplaying rotations).
- Programmatic scrolls: if the page has `scroll-behavior: smooth`, drive scrolls with `scrollTo({ behavior: "instant" })` per frame or they queue up.

## Voice

- Short sentences. Plain words the customer uses. Canadian spelling.
- Never: revolutionary, cutting-edge, game-changer, seamless, leverage, unlock, supercharge, effortless, AI-powered.
- Every page ends on one clear action.

## Don'ts

- No pills. No generic gradients. No glowing orange blobs. No testimonial walls or logo walls.
- No emoji in UI. No icon-only controls where a word would do.
- No more than one accent colour on screen at a time.
- Nothing that moves without a reason.

## Starter tokens (Tailwind v4)

```css
@theme {
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --color-brand: #ff5634;
  --color-ink: #0b0b0c;
  --color-ink-2: #5c5a55;
  --color-ink-3: #8a8780;
  --color-paper: #f7f6f3;
  --color-hairline: rgb(11 11 12 / 0.08);
  --ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --shadow-card: 0 1px 2px rgb(11 11 12 / 0.06), 0 8px 24px -12px rgb(11 11 12 / 0.16);
  --shadow-panel: 0 24px 80px -24px rgb(11 11 12 / 0.28), 0 1px 0 0 rgb(11 11 12 / 0.04);
  --container-site: 82.5rem;
}

@utility type-display {
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.05;
  text-wrap: balance;
}
```

Keep the utility named `type-display`, not `text-display`: `tailwind-merge` treats `text-*` as a colour class and will drop it.
