# Design System

**Status:** principles and token architecture only (**Planned**). No components exist; `src/design/tokens.css` holds
neutral placeholder values. Final tokens, typefaces and components are produced in Gate 3 after brand inputs arrive.
Nothing here has been rendered or tested.

## 1. Brand inputs (all [TO BE PROVIDED])

Company name, tagline, primary and secondary colour, logo, corporate email, address, telephone, social links. Stored in
the Site Settings global; shown with a visible placeholder marker until set. Never hardcoded in components.

## 2. Principles

1. Original identity; the named references (minimalist Apple, Stripe typography/hierarchy, Linear precision, Microsoft
   enterprise IA) inform quality bar only. No copied layouts, assets or proprietary typefaces.
2. Hierarchy over decoration: large confident type, generous whitespace, restrained palette, one accent.
3. Content first: the homepage communicates identity within seconds; avoid crowding.
4. Consistency through tokens and a small set of composable components.
5. Accessible by construction (WCAG 2.2 AA); motion is optional enhancement.
6. Real states always designed: empty, loading, error, success, disabled, focus, hover.

## 3. Token architecture (Tailwind CSS v4, CSS-first)

Two tiers, defined in `src/design/tokens.css` under `@theme`:

- **Primitive tokens:** raw scales (neutral ramp, brand ramp generated from the supplied colour, spacing, radii, type).
- **Semantic tokens:** purpose-named (`--color-surface`, `--color-text`, `--color-text-muted`, `--color-border`,
  `--color-brand-primary`, `--color-focus-ring`, `--color-danger/success/warning/info`). Components use semantic tokens
  only.

| Category | Rule |
|---|---|
| Colour | OKLCH; neutral ramp + one brand ramp; light theme first; dark theme [P]; every text/background pair meets AA (4.5:1 body, 3:1 large/UI) |
| Typography | Self-hosted via `next/font`; one sans family (+ optional mono); fluid scale with `clamp()`; line-height and measure tokens (prose ≤ 70ch). Typeface choice [P] (licensing + brand) |
| Spacing | 4px base scale; section rhythm tokens (`--space-section-*`) |
| Radii | `sm`, `md`, `lg`, `full` |
| Shadows | 3 elevations, subtle; no heavy glows |
| Container widths | content 72rem, prose 44rem, wide 90rem |
| Breakpoints | sm 640, md 768, lg 1024, xl 1280, 2xl 1536 (Tailwind defaults unless the design needs otherwise) |
| Motion | durations 120/200/360 ms, one standard easing; collapsed to 0 under `prefers-reduced-motion` |
| Component sizes | control heights (sm/md/lg), icon sizes, min touch target 44px |

Runtime brand override: layout reads brand colours from Site Settings and emits CSS variables on `:root`. Save-time
validation rejects colours that cannot produce AA-compliant pairings.

## 4. Component library plan

Primitives via shadcn/ui (Radix or Base UI primitives; choose at Gate 3 and record): Button, Link, Input, Textarea,
Select, Checkbox, Label, FormField (with accessible errors), Dialog, Sheet, Tabs, Accordion, Tooltip, Toast, Badge,
Card, Skeleton, Pagination, Breadcrumb. Site components: Header/MegaNav, MobileNav, Footer, Hero, SectionHeader,
ServiceCard, ProjectCard, ArticleCard, StatBlock (only renders verified stats), TestimonialBlock (only genuine),
CTA band, Enquiry form, Filter bar, Gallery, ShareButtons, RichText renderer, EmptyState, ErrorState.

Every interactive component documents: default, hover, focus-visible, active, disabled, loading, error, success.

## 5. Layout and responsiveness

Mobile-first. Verified at 320, 375, 768, 1024, 1440 widths and 200% zoom. No horizontal scroll. Images use
`next/image` with explicit dimensions (CLS ≤ 0.1), AVIF/WebP.

## 6. Admin (Payload) theming

Brand the Payload admin through its supported extension points (logo/icon components, CSS variables, custom nav,
dashboard widgets). Tailwind is not loaded in the admin group. Admin keeps its own information architecture grouped
by business area (Content, Business, People, System).

## 7. Accessibility requirements

Skip link, landmark structure, visible focus (≥3:1), labelled controls, error text linked via `aria-describedby`,
focus management in dialogs, no colour-only meaning, reduced motion, axe in CI + manual keyboard/screen-reader pass.

## 8. Governance

New values require a token; no ad-hoc hex/px in components (lint rule planned). Visual changes are documented here.
