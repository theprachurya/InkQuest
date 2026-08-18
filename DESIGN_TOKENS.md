# Design Tokens

This file acts as the source of truth for the **Study Planner** design direction's custom colors and styling variables. These tokens are implemented in `src/app/globals.css` using Tailwind v4 `@theme` directives.

## Colors

```css
--background: #FFFFFF; /* Clean white background */
--foreground: #111827; /* Dark gray for text */
--primary: #2563EB; /* Professional blue for primary actions */
--primary-hover: #1D4ED8; 
--accent: #8B5CF6; /* Subtle purple accent for AI/premium features */
--muted: #F3F4F6; /* Light gray for secondary surfaces */
--border: #E5E7EB; /* Subtle borders */
```

## Typography Guidelines
* **Display/headline font:** Inter or Geist for crisp, professional headings.
* **Body font:** Inter or Geist for highly readable body text.
* **Accent font:** JetBrains Mono for code or data-heavy annotations.

## Motion Guidelines
* Smooth, subtle easing functions (e.g., ease-out).
* Avoid excessive bouncing or extreme parallax; keep it snappy for power users.
