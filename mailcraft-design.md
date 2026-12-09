# PitchLeaf — Design Document
**Version:** 1.0  
**Status:** Draft  
**Last Updated:** June 2026

---

## 1. Design Philosophy

PitchLeaf lives inside a Chrome popup — a constrained 380px-wide canvas that must feel fast, focused, and frictionless. The design philosophy is:

- **One job per screen.** Every screen does exactly one thing. No multi-step forms crammed onto one view.
- **Context first.** The extension knows where the user is. Surface that intelligence immediately so the user feels "this gets me."
- **Write less, send more.** The user's primary action is tapping a button. The AI does the heavy lifting. Inputs should feel effortless, not like filling a form.
- **Gmail is the destination.** PitchLeaf is a launcher, not an inbox. Never try to replace Gmail; just make getting there effortless.

---

## 2. Visual Design System

### 2.1 Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--brand-primary` | `#4F46E5` | Primary buttons, links, active states |
| `--brand-light` | `#EEF2FF` | Button hover, selected chips, backgrounds |
| `--surface` | `#FFFFFF` | Popup background |
| `--surface-muted` | `#F8F9FA` | Input backgrounds, dividers |
| `--text-primary` | `#111827` | Headlines, body text |
| `--text-secondary` | `#6B7280` | Labels, hints, helper text |
| `--text-muted` | `#9CA3AF` | Placeholders |
| `--success` | `#059669` | Confirmed actions |
| `--error` | `#DC2626` | Errors, warnings |
| `--border` | `#E5E7EB` | Input borders, dividers |

The indigo-primary palette signals intelligence and productivity without being corporate-grey or startup-neon.

### 2.2 Typography

- **Font:** `Inter` (loaded from Google Fonts, fallback: system-ui)
- **Scale:**
  - `18px / 700` — Screen titles
  - `14px / 600` — Section labels, button text
  - `13px / 400` — Body, input text
  - `12px / 400` — Helper text, captions
- **Line-height:** 1.5 for body text, 1.2 for headings
- **Letter-spacing:** Normal; `-0.01em` for headings

### 2.3 Spacing Scale

Uses a 4px base unit: `4 / 8 / 12 / 16 / 20 / 24 / 32px`

### 2.4 Components

**Primary Button**
- Background: `--brand-primary`, text: white
- 36px height, 12px horizontal padding, 6px border-radius
- Hover: slightly darkened (`#4338CA`)
- Disabled: 40% opacity

**Secondary Button**
- Background: transparent, border: `--border`, text: `--text-primary`
- Same size as primary

**Text Input**
- Background: `--surface-muted`, border: `--border`, border-radius: 6px
- Height: 36px for single-line, auto for textarea
- Focus: border color `--brand-primary`, 2px outline ring

**Tone Chip (selectable)**
- Pill shape, 28px height, 12px padding
- Default: `--surface-muted` bg, `--text-secondary` text
- Selected: `--brand-light` bg, `--brand-primary` text, `--brand-primary` border

**Context Banner**
- Horizontal pill at top of compose screen
- Background: `--brand-light`, border-left: 3px solid `--brand-primary`
- Shows extracted role + company, collapsible

---

## 3. Extension Screens

The extension has 5 distinct screens. Each screen maps to exactly one step in the user journey.

---

### Screen 1: Welcome / Sign-In
**Trigger:** First launch or signed-out state

**Layout:**
```
┌──────────────────────────────────┐
│  ✉️  PitchLeaf                   │  ← 52px header, brand color bg
│                                  │
│     [Logo / Illustration]        │  ← 80px centered illustration
│                                  │
│  Write smarter emails,           │  ← 18px headline
│  straight from any page.         │
│                                  │
│  ┌────────────────────────────┐  │
│  │  G  Sign in with Google    │  ← Google OAuth button
│  └────────────────────────────┘  │
│                                  │
│  Your data stays on your device  │  ← 12px muted caption
└──────────────────────────────────┘
```

**Behavior:**
- Google OAuth button triggers `chrome.identity.getAuthToken`
- On success → navigate to Screen 2 (Profile Setup) if first login, else Screen 3 (Compose)
- Privacy caption reassures user: no data leaves device except to Gemini API

---

### Screen 2: Profile Setup
**Trigger:** First login only (or from Settings → Edit Profile)

**Layout:**
```
┌──────────────────────────────────┐
│  ← Profile Setup    Step 1 of 1  │  ← sub-header
├──────────────────────────────────┤
│  Help the AI write like you.     │  ← 14px description
│                                  │
│  Your Name                       │  ← label
│  ┌────────────────────────────┐  │
│  │  Priya Sharma              │  ← pre-filled from Google
│  └────────────────────────────┘  │
│                                  │
│  Your Current Status             │
│  ┌────────────────────────────┐  │
│  │  e.g. Final year B.Tech... │  ← textarea, 2 rows
│  └────────────────────────────┘  │
│                                  │
│  Your Key Skills (add up to 5)   │
│  ┌──────────────┐ + Add Skill    │
│  │ React  ×     │                │  ← tag chips
│  │ Node.js ×    │                │
│  └──────────────┘                │
│                                  │
│  ┌────────────────────────────┐  │
│  │       Save Profile  →      │  ← primary button
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

**Behavior:**
- All fields optional but recommended — show inline nudge if user skips
- "Save Profile" → store in `chrome.storage.local`, navigate to Screen 3
- Also prompt for Gemini API key if not set (inline small section or modal)

---

### Screen 3: Compose
**Trigger:** Main screen after sign-in, every time extension opens

**Layout:**
```
┌──────────────────────────────────┐
│  PitchLeaf          👤  ⚙️       │  ← header; avatar, settings icon
├──────────────────────────────────┤
│  ╔══════════════════════════════╗ │
│  ║ 📌 React Dev Intern @ Swiggy║ ← Context banner (detected from page)
│  ╚══════════════════════════════╝ │
│                      ▾ dismiss   │
│                                  │
│  To                              │
│  ┌────────────────────────────┐  │
│  │  hr@company.com            │  │
│  └────────────────────────────┘  │
│                                  │
│  What's this email about?        │
│  ┌────────────────────────────┐  │
│  │  Applying for the React    │  │  ← textarea, 2 rows
│  │  Dev internship role       │  │
│  └────────────────────────────┘  │
│                                  │
│  Tone                            │
│  ┌──────────┐┌──────────┐┌─────┐ │
│  │ Professional ││ Enthused ││ Crisp│ ← tone chips
│  └──────────┘└──────────┘└─────┘ │
│                                  │
│  ┌────────────────────────────┐  │
│  │   ✨ Generate Email        │  ← primary CTA
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

**Behavior:**
- If on a recognized job site, context banner is auto-populated
- If no context detected, banner is hidden
- "To" field: type or paste recipient email; basic email validation on blur
- Tone chips: only one selectable at a time; default = Professional
- "Generate Email" → disabled if "To" is empty; shows inline validation message
- Clicking "Generate" → transitions to Screen 4 (Loading)

---

### Screen 4: Loading
**Trigger:** After tapping "Generate Email"

**Layout:**
```
┌──────────────────────────────────┐
│  PitchLeaf          👤  ⚙️       │
├──────────────────────────────────┤
│                                  │
│                                  │
│        ✨ Writing your email...  │  ← animated ellipsis
│                                  │
│   [Indigo progress shimmer bar]  │  ← subtle shimmer animation
│                                  │
│   "Personalizing to your         │  ← rotating tip/humor lines
│    background..."                │
│                                  │
│                                  │
│  ┌────────────────────────────┐  │
│  │       Cancel               │  ← secondary, aborts API call
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

**Behavior:**
- Rotating flavor text while waiting: "Reading the job post...", "Channeling your inner professional...", "Almost ready..."
- If generation fails → return to Screen 3 with an inline error banner
- "Cancel" aborts the fetch call and returns to Screen 3

---

### Screen 5: Draft Review
**Trigger:** After successful AI generation

**Layout:**
```
┌──────────────────────────────────┐
│  ← Edit           ↻ Regenerate  │  ← sub-header actions
├──────────────────────────────────┤
│  Subject                         │
│  ┌────────────────────────────┐  │
│  │  Application for React...  │  ← editable subject
│  └────────────────────────────┘  │
│                                  │
│  ┌────────────────────────────┐  │
│  │  Dear Hiring Team,         │  │
│  │                            │  │  ← scrollable textarea
│  │  I am writing to express   │  │     max-height: 220px
│  │  my interest in the React  │  │     overflow-y: scroll
│  │  Developer Intern role...  │  │
│  │                            │  │
│  └────────────────────────────┘  │
│  342 characters                  │  ← char count
│                                  │
│  ┌────────────────────────────┐  │
│  │  📬  Open in Gmail  →      │  ← primary CTA
│  └────────────────────────────┘  │
│  ┌────────────────────────────┐  │
│  │  📋  Copy to Clipboard     │  ← secondary CTA
│  └────────────────────────────┘  │
└──────────────────────────────────┘
```

**Behavior:**
- Subject and body are both directly editable inline (no separate edit mode)
- "↻ Regenerate" → re-calls Gemini with same context; shows loading again
- "← Edit" → returns to Screen 3 with all fields preserved
- "Open in Gmail" → constructs Gmail compose URL, opens in new tab
- "Copy to Clipboard" → copies formatted "Subject: ...\n\n[body]" to clipboard, shows brief toast

---

### Screen: Settings (Side Panel / Modal)
**Trigger:** Gear icon on any main screen

**Layout:**
```
┌──────────────────────────────────┐
│  ← Settings                      │
├──────────────────────────────────┤
│  Account                         │  ← section label
│  👤 Priya Sharma                 │
│     priya@gmail.com              │
│     [Edit Profile]   [Sign Out]  │
├──────────────────────────────────┤
│  AI Configuration                │
│  Gemini API Key                  │
│  ┌────────────────────────────┐  │
│  │  ••••••••••••••••••••••   │  │  ← masked; show/hide toggle
│  └────────────────────────────┘  │
│  [Get a free key →]              │  ← link to aistudio.google.com
├──────────────────────────────────┤
│  About                           │
│  PitchLeaf v1.0.0                │
│  Made with ❤️ — Free Forever     │
└──────────────────────────────────┘
```

---

## 4. User Flow Diagram

```
INSTALL EXTENSION
       │
       ▼
 First Launch?
    YES ──► [Screen 1: Sign In] ──► Google OAuth
                                         │
                          Success ◄──────┘
                              │
                              ▼
                    [Screen 2: Profile Setup]
                              │
                         Save Profile
                              │
                ┌─────────────▼──────────────┐
                │                            │
                ▼                            │
       [Screen 3: Compose] ◄─────────── Returning User
                │
    ┌───────────┴────────────┐
    │ Fill: To, Topic, Tone  │
    └───────────┬────────────┘
                │
         Click Generate
                │
                ▼
       [Screen 4: Loading]
                │
          ┌─────┴──────┐
          │            │
        Error        Success
          │            │
          ▼            ▼
     Screen 3     [Screen 5: Draft Review]
     + error           │
     banner       ┌────┴────┐
                  │         │
              Edit/     Open in Gmail
              Regen          │
                         New Tab:
                       Gmail Compose
                       (pre-filled)
                             │
                         User sends
                         from Gmail
```

---

## 5. Context Detection States

The compose screen behaves differently based on what PitchLeaf detects on the current page.

| State | What Happens |
|-------|-------------|
| **Job site detected, parsed fully** | Context banner shows role + company; "Purpose" field pre-filled |
| **Job site detected, partial parse** | Context banner shows page title only; "Purpose" field is empty |
| **Non-job page** | No context banner; compose form is clean and empty |
| **Gmail itself** | Extension shows a gentle nudge: "You're already in Gmail! Use me on job sites." |

---

## 6. Error States

| Error | Where Shown | Message |
|-------|------------|---------|
| Empty "To" field on Generate | Inline under field | "Enter a recipient email to continue" |
| Invalid email format | Inline under field | "This doesn't look like a valid email" |
| No Gemini API key | Modal before generation | "Add your free Gemini API key to get started" |
| Gemini API rate limit | Banner on Screen 4 failure | "AI limit reached. Try again in a minute." |
| Network offline | Banner on Screen 4 failure | "No internet connection. Check your Wi-Fi and try again." |
| Gmail URL too long | Toast on "Open in Gmail" | "Email is long — it may be truncated in Gmail. Try copying instead." |

---

## 7. Responsive & Accessibility

- Popup fixed width: **380px**, min-height: **480px**, max-height: **600px** (scrolls internally)
- All interactive elements are keyboard-accessible (`Tab` order matches visual order)
- Focus rings visible (not removed with `outline: none`)
- Color is never the only differentiator — icons and text accompany color signals
- Input labels always visible (no placeholder-only labels)
- Reduced motion: loading animation falls back to static spinner if `prefers-reduced-motion`

---

## 8. Popup vs. Side Panel Consideration

Chrome MV3 supports both popup (click extension icon) and side panel (persistent panel alongside page). For v1, we use **popup** because:
- Faster to build
- Less intrusive on the user's reading experience
- Users are familiar with extension popups

In v2, we may offer a **side panel mode** for power users who want to compose while reading the job posting.

---

## 9. Iconography

- Extension icon: 16/32/48/128px PNG — envelope + sparkle glyph, indigo on white
- In-popup icons: Lucide icon set (MIT licensed, ships as SVG)
  - `Mail`, `Sparkles`, `ChevronLeft`, `RefreshCw`, `Clipboard`, `Settings`, `LogOut`, `User`, `AlertCircle`

---

## 10. Animation Specifications

| Element | Animation | Duration | Easing |
|---------|-----------|----------|--------|
| Screen transitions | Fade + 8px slide-up | 150ms | ease-out |
| Loading shimmer | Horizontal shimmer sweep | 1.5s | linear, infinite |
| Tone chip select | Scale 0.97 → 1.0 | 100ms | ease-out |
| Toast notification | Slide up from bottom | 200ms | ease-out; auto-dismiss 2.5s |
| Context banner appear | Fade in | 200ms | ease-out |

---

*Document owned by: Design Team*  
*Assets to be delivered: Figma file with all 5 screens + component library*
