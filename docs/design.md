# Pasal Karobar Design System

## Visual identity

Navy on cool, pale blue-grey. Flat cards, no gradients, almost no shadows. Money is the loudest thing on every screen and everything else stays quiet.

## Colour

All colours live in `src/styles/curator.css`. Use the class names below, never a hex value in a component.

| Meaning                       | Class                   | Value     |
| ----------------------------- | ----------------------- | --------- |
| Actions and the selected item | `primary`               | `#022448` |
| Money in                      | `secondary`             | `#0B6B4B` |
| Money out                     | `tertiary`              | `#8A4600` |
| Errors and removals only      | `error`                 | `#B3261E` |
| Page                          | `surface`               | `#F7F9FC` |
| Card                          | `surface-container-low` | `#EBF0F7` |
| Text                          | `on-surface`            | `#15202E` |
| Secondary text                | `on-surface-variant`    | `#405062` |

A fall in profit is amber, not red: it is not an error. The brand colour is the "Brand" block at the top of the file. There is no dark mode.

## Typography

- **Typeface**: [Mukta](https://fonts.google.com/specimen/Mukta) across the app. It covers Latin and Devanagari, so English and Nepali text match.
- **Sizes**: 14px minimum (`text-xs`, `text-label-sm`), 16px for secondary text (`text-sm`), 18px for body text (`text-base`). Do not use pixel sizes below 14px.
- **Headings & data**: **600–700** weight.
- **Body & labels**: **400–500**, never light.
- **Labels**: sentence case without letter-spacing. Small capitals are hard to read.
- **Currency/Data**: Semi-bold, large figures for primary metrics (e.g., "Rs. 1,072").

## Money

- Use `<Amount>` for a figure, with `tone="in"` or `tone="out"`. It respects the hide-amounts switch.
- One format: `रू 2,790`, grouped by lakh. Figures are exact below one lakh. Where space is short, larger ones read `रू 1.25 lakh`.

## Shared pieces (`src/components/ui`)

- `Card`, `EmptyState`, `Amount`, `SegmentedTabs`, `Button`, and `FIELD_LABEL` for form labels. Use these before writing a new one.
- Corners: 20px for cards, 14px for buttons and fields, fully round for tabs and chips.

## Motion

- Motion confirms a tap or shows what changed. It never delays an entry, and stays under 300ms.
- Buttons press in (120ms). Tabs and the bottom bar slide their highlight (200ms). Pages fade in and rise 8px (200ms).
- With reduced motion on, slides and rises become fades or nothing.

## Components

### Navigation

- **Mobile**: Fixed bottom navigation bar with clear iconography (Dashboard, Activity, Settings).
- **Active state**: white icon on a navy pill, with a dark, bold label.

### Buttons

Use the shared `Button` component (`src/components/ui/button.tsx`):

- **Primary** (`variant="primary"`) — main actions: navy fill, white text. Sizes: `cta` (48px) for forms/dialogs, `prominent` (56px) for hero actions (New Entry, Record Transaction).
- **Secondary** (`variant="secondary"`) — cancel, alternate actions: outlined, dark text.
- **Ghost** — icon-only toolbar/nav controls; not for primary page actions.

### Confirm drawer

- Global **`ConfirmDrawer`** (`src/components/confirm-drawer/`) — bottom sheet drawer for destructive or important confirmations.
- Use **`useConfirmDrawer().confirm()`** or **`runConfirmedAction()`** from any client component inside `ConfirmDrawerProvider`.

## Layout & Spacing

- **Padding**: Generous padding (`1.5rem`) within cards and containers.
- **Grid**: Fluid vertical stack for mobile, maintaining clear vertical rhythm between sections.

## Calendar

- Dates travel through the app as A.D. date keys (`YYYY-MM-DD`). `src/utils/calendar.ts` answers week, month and year questions in either calendar; do not do calendar maths with `Date`.
- Nepali month lengths live in `src/constants/bs-month-lengths.ts`. Each April, check the new year's row against the official calendar and raise `BS_LAST_CONFIRMED_YEAR`.
- Weeks start on Sunday in the Nepali calendar and on Monday in the A.D. one.
- The period picker shows the English date under each Nepali one, offers only days between the first entry and today, and works by keyboard.
