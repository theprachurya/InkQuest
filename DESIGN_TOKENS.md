# Design Tokens

This file acts as the source of truth for the **Loud Study** design direction's custom colors and styling variables. These tokens are implemented in `src/app/globals.css` using Tailwind v4 `@theme` directives.

## Colors

```css
--paper: #F5F1E6;     /* warm newsprint background, not pure white */
--ink:   #141414;     /* near-black line/text */
--pow:   #FF3B30;     /* comic red — primary CTA / energy color */
--zap:   #FFCE00;     /* acid yellow — highlight / secondary */
--bam:   #2F6FED;     /* electric blue — links / info, NOT purple */
--combo: #FF2E93;     /* hot pink — rare accent, streak/celebration */
--streak:#39FF14;     /* neon green — success/streak signal */
```

## Typography Guidelines
* **Display/headline font:** (e.g., Bricolage Grotesque) for headings.
* **Body font:** (e.g., Space Grotesk) for readable body text.
* **Accent font:** (e.g., Caveat) for annotations/journal entries.

## Motion Guidelines
* Bouncy springs for cards/modals.
* Ensure `prefers-reduced-motion` drops overshoot/parallax.
