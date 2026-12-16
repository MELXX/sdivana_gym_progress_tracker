# Form design system

Form is a calm, focused training tracker. The interface uses a pale neutral canvas, cool aqua surfaces, dark readable text, and a small amount of signal red for actions and goal status.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| `--background` / `--palette-bg` | `#F5F5F5` | App canvas and page background |
| `--secondary` / `--palette-mist` | `#DFF1F1` | Selected navigation, soft icon fills, quiet progress states |
| `--accent` / `--palette-slate` | `#BBD5DA` | Charts, progress fills, secondary emphasis |
| `--primary` / `--palette-signal` | `#FF0000` | Primary action, active goal indicator, small alert details |
| `--foreground` | `#222B2D` | Main text |
| `--muted-foreground` | `#778486` | Secondary labels and supporting copy |
| `--card` | `#FFFFFF` | Cards and raised surfaces |
| `--border` | `#E7ECEC` | Card outlines and dividers |

Use semantic shadcn tokens (`bg-background`, `text-foreground`, `bg-primary`, `border-border`) in components. Prefer aqua for larger areas and red for short, high-priority signals. Keep red text on white or pale surfaces; use white text on red buttons.

## Typography

- **Display and headings:** Manrope, weights 600–800. Use for page titles, section titles, KPI values, and workout names.
- **Interface and body:** DM Sans, weights 400–700. Use for labels, descriptions, navigation, and controls.
- **Page title:** 28–30 px, weight 700, tight letter spacing.
- **Section title:** 15–16 px, weight 700.
- **Body:** 12–14 px, weight 400–500, line height 1.45–1.6.
- **Metadata:** 8–10 px, weight 600–700, uppercase labels with 0.8–1.1 px tracking.

## Shape and spacing

- Base radius: `--radius: 0.75rem`; compact controls use 6–8 px corners.
- Cards use white surfaces, a 1 px cool gray border, and a very soft shadow.
- Use 8 px as the base spacing unit. Keep dashboard card gaps around 12–16 px.
- Use Lucide icons at 16–18 px in controls and 14–17 px in compact icon tiles.

## Components and interaction

- **Primary button:** red fill, white label, clear action verb, 36–40 px high.
- **Secondary button:** white fill, cool border, muted dark label.
- **Selected navigation:** pale aqua fill with a darker aqua icon; avoid using red as a large navigation surface.
- **Metric card:** uppercase metadata, prominent numeric value, one comparison, optional restrained sparkline or progress track.
- **Progress:** aqua for routine completion; red only when highlighting the central monthly goal.
- **Focus and hover:** keep controls keyboard reachable; use the semantic red ring token for focus and a subtle surface change for hover.

## Responsive behavior

The dashboard uses a persistent compact rail on tablet and mobile, two KPI columns on smaller screens, and a single-column chart/calendar layout on narrow viewports. Keep workout names and primary actions visible at all widths.
