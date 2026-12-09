# PitchLeaf — Tech Stack & Implementation Guide
**Version:** 1.0  
**Status:** Draft  
**Last Updated:** June 2026

---

## 1. Architecture Overview

PitchLeaf is a **fully client-side Chrome Extension (Manifest V3)**. There is no backend server, no database, and no cloud hosting. Every piece of logic runs inside the browser.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CHROME BROWSER                           │
│                                                                 │
│  ┌────────────────┐    ┌──────────────────────────────────┐     │
│  │  Content Script │    │           Extension Popup         │     │
│  │ (runs on page)  │───►│  React UI + State Management     │     │
│  │                 │    │                                  │     │
│  │ • Detect job    │    │  • Compose Form                  │     │
│  │   site context  │    │  • AI Draft Review               │     │
│  │ • Extract role, │    │  • Settings Screen               │     │
│  │   company, meta │    └──────────────┬───────────────────┘     │
│  └────────────────┘                   │                         │
│                                       │                         │
│  ┌────────────────────────────────────▼───────────────────┐     │
│  │               chrome.storage.local                      │     │
│  │  { user, profile, apiKey, drafts[] }                    │     │
│  └────────────────────────────────────────────────────────┘     │
│                                                                 │
└──────────────────────────────────┬──────────────────────────────┘
                                   │ HTTPS API calls
              ┌────────────────────┼────────────────────┐
              │                    │                    │
              ▼                    ▼                    ▼
   Google OAuth 2.0      Gemini 1.5 Flash API     Gmail Compose URL
   (Chrome Identity)     (aistudio.google.com)    (mail.google.com)
   Free / built-in       Free tier, user key      No API needed
```

---

## 2. Tech Stack

### 2.1 Core

| Layer | Technology | Why |
|-------|-----------|-----|
| Extension platform | Chrome Extension Manifest V3 | Required for Chrome; MV3 is current standard |
| UI framework | React 18 + TypeScript | Component model fits multi-screen popup well; type safety catches bugs early |
| Build tool | Vite + `vite-plugin-web-extension` | Fast HMR during dev; clean production bundle |
| Styling | Tailwind CSS v3 | Utility-first; no extra CSS files; tree-shakes perfectly |
| Icons | Lucide React | MIT licensed; SVG-based; consistent line style |
| State management | Zustand | Lightweight (1KB); no boilerplate; perfect for popup-scale state |

### 2.2 Chrome Extension APIs Used

| API | Usage |
|-----|-------|
| `chrome.identity` | Google Sign-In (OAuth 2.0) |
| `chrome.storage.local` | Persist user profile, API key, draft history |
| `chrome.tabs` | Open Gmail compose URL in new tab |
| `chrome.scripting` | Inject content script to extract page context |
| `chrome.runtime` | Message passing between content script ↔ popup |

### 2.3 External Services (All Free Tier)

| Service | Purpose | Free Tier Limits |
|---------|---------|-----------------|
| Google OAuth (via Chrome Identity API) | User sign-in | Free, built into Chrome |
| Google Gemini 1.5 Flash | AI email generation | 15 RPM, 1,500 req/day, 1M tokens/day |
| Gmail Compose URL | Open pre-filled compose window | Free, no API needed |

---

## 3. Project File Structure

```
pitchleaf/
├── manifest.json              # MV3 manifest
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
│
├── public/
│   ├── icons/
│   │   ├── icon16.png
│   │   ├── icon32.png
│   │   ├── icon48.png
│   │   └── icon128.png
│   └── fonts/
│       └── inter.woff2        # Local font to avoid CSP issues
│
├── src/
│   ├── popup/                 # Main popup UI
│   │   ├── main.tsx           # React entry point
│   │   ├── App.tsx            # Router / screen switcher
│   │   ├── screens/
│   │   │   ├── SignIn.tsx
│   │   │   ├── ProfileSetup.tsx
│   │   │   ├── Compose.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── DraftReview.tsx
│   │   │   └── Settings.tsx
│   │   ├── components/
│   │   │   ├── ContextBanner.tsx
│   │   │   ├── ToneChips.tsx
│   │   │   ├── EmailTextarea.tsx
│   │   │   ├── TagInput.tsx   # Skills tag input
│   │   │   ├── Toast.tsx
│   │   │   └── Header.tsx
│   │   ├── store/
│   │   │   └── useStore.ts    # Zustand store
│   │   └── popup.html
│   │
│   ├── content/               # Content script
│   │   ├── index.ts           # Main entry; listens for message from popup
│   │   └── parsers/
│   │       ├── linkedin.ts
│   │       ├── indeed.ts
│   │       ├── internshala.ts
│   │       ├── naukri.ts
│   │       ├── glassdoor.ts
│   │       ├── wellfound.ts
│   │       └── generic.ts     # Fallback: title + meta
│   │
│   ├── background/            # Service worker
│   │   └── index.ts           # Minimal; handles identity auth flow
│   │
│   └── lib/
│       ├── auth.ts            # chrome.identity helpers
│       ├── storage.ts         # chrome.storage typed wrappers
│       ├── gemini.ts          # Gemini API client
│       ├── gmail.ts           # Gmail compose URL builder
│       └── prompts.ts         # AI prompt templates
│
└── dist/                      # Built extension (load unpacked from here)
```

---

## 4. Manifest (manifest.json)

```json
{
  "manifest_version": 3,
  "name": "PitchLeaf — AI Email Composer",
  "version": "1.0.0",
  "description": "Write smart job application emails from any webpage with AI.",
  "icons": {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "action": {
    "default_popup": "popup/popup.html",
    "default_icon": "icons/icon48.png"
  },
  "background": {
    "service_worker": "background/index.js",
    "type": "module"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/index.js"],
      "run_at": "document_idle"
    }
  ],
  "permissions": [
    "identity",
    "storage",
    "tabs",
    "scripting",
    "activeTab"
  ],
  "host_permissions": [
    "https://generativelanguage.googleapis.com/*"
  ],
  "oauth2": {
    "client_id": "YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile"
    ]
  },
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self';"
  }
}
```

**Important notes:**
- Only 2 OAuth scopes: email + profile. No Gmail API scope — we don't read/send mail.
- `host_permissions` only for Gemini API endpoint
- `<all_urls>` for content scripts — needed for context extraction on any job site

---

## 5. Key Implementation Details

### 5.1 Google Sign-In (auth.ts)

```typescript
// lib/auth.ts
export async function signInWithGoogle(): Promise<GoogleUser> {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, async (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(chrome.runtime.lastError);
        return;
      }
      // Fetch user profile with the token
      const response = await fetch(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const user = await response.json();
      resolve({ name: user.name, email: user.email, picture: user.picture, token });
    });
  });
}

export async function signOut(): Promise<void> {
  return new Promise((resolve) => {
    chrome.identity.clearAllCachedAuthTokens(resolve);
  });
}
```

### 5.2 Storage Layer (storage.ts)

```typescript
// lib/storage.ts
export interface AppStorage {
  user: { name: string; email: string; picture: string } | null;
  profile: { status: string; skills: string[]; background: string } | null;
  apiKey: string | null;
  drafts: Array<{ to: string; subject: string; body: string; createdAt: string }>;
}

export async function getStorage<K extends keyof AppStorage>(key: K): Promise<AppStorage[K]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => resolve(result[key] ?? null));
  });
}

export async function setStorage<K extends keyof AppStorage>(
  key: K, value: AppStorage[K]
): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, resolve);
  });
}
```

### 5.3 Content Script Message Passing

```typescript
// content/index.ts
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_PAGE_CONTEXT') {
    const context = extractPageContext();
    sendResponse(context);
    return true; // keep channel open for async
  }
});

function extractPageContext(): PageContext {
  const url = window.location.href;
  if (url.includes('linkedin.com/jobs')) return parseLinkedIn();
  if (url.includes('indeed.com')) return parseIndeed();
  if (url.includes('internshala.com')) return parseInternshala();
  if (url.includes('naukri.com')) return parseNaukri();
  if (url.includes('glassdoor.com')) return parseGlassdoor();
  if (url.includes('wellfound.com')) return parseWellfound();
  return parseGeneric();
}

// popup calls it like:
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const context = await chrome.tabs.sendMessage(tab.id!, { type: 'GET_PAGE_CONTEXT' });
```

### 5.4 Gemini API Client (gemini.ts)

```typescript
// lib/gemini.ts
export interface GenerateEmailParams {
  userProfile: { name: string; status: string; skills: string[]; background: string };
  context: PageContext | null;
  recipientEmail: string;
  purpose: string;
  tone: 'professional' | 'enthusiastic' | 'concise';
  apiKey: string;
}

export async function generateEmail(params: GenerateEmailParams): Promise<{
  subject: string;
  body: string;
}> {
  const prompt = buildPrompt(params);

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${params.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 600,
          responseMimeType: 'application/json'
        }
      })
    }
  );

  if (!response.ok) {
    const err = await response.json();
    if (response.status === 429) throw new Error('RATE_LIMIT');
    throw new Error(err.error?.message ?? 'GEMINI_ERROR');
  }

  const data = await response.json();
  const text = data.candidates[0].content.parts[0].text;
  const parsed = JSON.parse(text);
  return { subject: parsed.subject, body: parsed.body };
}
```

### 5.5 Prompt Engineering (prompts.ts)

```typescript
// lib/prompts.ts
export function buildPrompt(params: GenerateEmailParams): string {
  const { userProfile, context, recipientEmail, purpose, tone } = params;

  const toneInstructions = {
    professional: 'formal, respectful, and confident. No filler phrases.',
    enthusiastic: 'warm and genuinely excited. Show personality while staying appropriate.',
    concise: 'very brief (under 120 words). Get to the point immediately.'
  };

  return `You are an expert email writer. Generate a job application or outreach email.

SENDER PROFILE:
- Name: ${userProfile.name}
- Status: ${userProfile.status}
- Skills: ${userProfile.skills.join(', ')}
- Background: ${userProfile.background}

${context ? `JOB CONTEXT (extracted from webpage):
- Role: ${context.role ?? 'Not specified'}
- Company: ${context.company ?? 'Not specified'}
- Key requirements: ${context.requirements ?? 'Not specified'}` : ''}

EMAIL DETAILS:
- Recipient: ${recipientEmail}
- Purpose: ${purpose}
- Tone: ${toneInstructions[tone]}

INSTRUCTIONS:
- Write a complete email (greeting + body + sign-off)
- Use the sender's background naturally, don't just list skills
- Keep it under 200 words unless the concise tone is selected
- Do not use generic phrases like "I am writing to express my interest"
- Sound human, not AI-generated

Respond ONLY with a JSON object in this format (no markdown, no extra text):
{"subject": "...", "body": "..."}`;
}
```

### 5.6 Gmail Compose URL Builder (gmail.ts)

```typescript
// lib/gmail.ts
export function buildGmailComposeUrl(params: {
  to: string;
  subject: string;
  body: string;
}): string {
  const base = 'https://mail.google.com/mail/?view=cm&fs=1';
  const to = encodeURIComponent(params.to);
  const su = encodeURIComponent(params.subject);
  // Gmail URL body has a ~1800 char limit; truncate gracefully
  const body = encodeURIComponent(params.body.slice(0, 1800));
  return `${base}&to=${to}&su=${su}&body=${body}`;
}

export function isBodyTruncated(body: string): boolean {
  return body.length > 1800;
}

export async function openGmailCompose(params: {
  to: string; subject: string; body: string;
}): Promise<void> {
  const url = buildGmailComposeUrl(params);
  await chrome.tabs.create({ url, active: true });
}
```

---

## 6. Zustand Store Design (useStore.ts)

```typescript
// store/useStore.ts
interface AppState {
  // Auth
  user: GoogleUser | null;
  isAuthenticated: boolean;

  // Profile
  profile: UserProfile | null;
  hasCompletedSetup: boolean;

  // Current session
  currentScreen: 'signin' | 'profile-setup' | 'compose' | 'loading' | 'draft-review' | 'settings';
  pageContext: PageContext | null;

  // Compose form
  recipientEmail: string;
  purpose: string;
  tone: 'professional' | 'enthusiastic' | 'concise';

  // Draft
  draft: { subject: string; body: string } | null;
  generationError: string | null;

  // Actions
  setScreen: (screen: AppState['currentScreen']) => void;
  setDraft: (draft: { subject: string; body: string }) => void;
  setGenerationError: (msg: string | null) => void;
  updateDraft: (changes: Partial<{ subject: string; body: string }>) => void;
  // ... etc
}
```

---

## 7. Content Script Parsers

### LinkedIn Jobs Parser

```typescript
// content/parsers/linkedin.ts
export function parseLinkedIn(): PageContext {
  const role = document.querySelector('.job-details-jobs-unified-top-card__job-title')
    ?.textContent?.trim()
    ?? document.querySelector('h1')?.textContent?.trim();

  const company = document.querySelector('.job-details-jobs-unified-top-card__company-name a')
    ?.textContent?.trim();

  const requirements = Array.from(
    document.querySelectorAll('.job-details-about-the-job-module__description li')
  ).slice(0, 5).map(el => el.textContent?.trim()).join('; ');

  return { role, company, requirements, source: 'linkedin' };
}
```

### Generic Fallback

```typescript
// content/parsers/generic.ts
export function parseGeneric(): PageContext {
  const role = document.title.replace(/[-|].*$/, '').trim(); // strip site name
  const company = document.querySelector('meta[property="og:site_name"]')
    ?.getAttribute('content') ?? undefined;
  const description = document.querySelector('meta[name="description"]')
    ?.getAttribute('content') ?? undefined;

  return { role, company, requirements: description, source: 'generic' };
}
```

---

## 8. Development Setup

### Prerequisites

```bash
node >= 18
npm >= 9
```

### Install & Run

```bash
# Clone / create project
npm create vite@latest pitchleaf -- --template react-ts
cd pitchleaf

# Install deps
npm install zustand lucide-react
npm install -D tailwindcss postcss autoprefixer vite-plugin-web-extension
npx tailwindcss init -p

# Dev build (watch mode)
npm run dev

# Production build
npm run build
# Output: dist/ folder
```

### Load in Chrome

1. Go to `chrome://extensions`
2. Enable "Developer mode" (top-right toggle)
3. Click "Load unpacked"
4. Select the `dist/` folder
5. Pin PitchLeaf to toolbar

### Google Cloud OAuth Setup (Free)

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Create a new project: "PitchLeaf"
3. Go to APIs & Services → Credentials
4. Create OAuth 2.0 Client ID → Application type: Chrome Extension
5. Enter your Extension ID (from `chrome://extensions` after loading unpacked)
6. Copy the Client ID into `manifest.json`'s `oauth2.client_id`

### Gemini API Key (Free)

1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Sign in with Google account
3. Click "Get API Key" → Create API key
4. Free tier: **1,500 requests/day**, **15 requests/minute**
5. User pastes this key into PitchLeaf's Settings screen

---

## 9. Free Tier Limits Reference

| Service | Limit | Impact |
|---------|-------|--------|
| Gemini 1.5 Flash | 15 RPM, 1,500 RPD | ~50 emails/day per user comfortably |
| chrome.storage.local | 10 MB | Stores ~10,000 email drafts; no concern |
| Google OAuth | Unlimited | Free for all uses |
| Gmail Compose URL | ~1,800 chars in body param | Long emails truncated; show warning |
| Chrome Web Store | $5 one-time developer fee | Only when publishing publicly |

---

## 10. Implementation Phases

### Phase 1 — Skeleton (Week 1)
- Vite + React + Tailwind project setup
- Manifest V3 with correct permissions
- `chrome.storage` typed wrappers
- Google Sign-In working end-to-end
- Navigation between screens (hardcoded)

### Phase 2 — Content Intelligence (Week 1–2)
- Content script scaffolding + message passing
- LinkedIn and Generic parsers
- Context banner appearing in popup
- Profile setup form saving to storage

### Phase 3 — AI Integration (Week 2)
- Gemini API key setup screen
- `gemini.ts` client with error handling
- Prompt engineering + JSON response parsing
- Loading screen with abort
- Draft review screen (editable)

### Phase 4 — Gmail Launch (Week 2)
- `buildGmailComposeUrl` util
- "Open in Gmail" opens compose
- "Copy to Clipboard" with toast
- Body length warning

### Phase 5 — Polish (Week 3)
- Indeed, Internshala, Naukri, Glassdoor, Wellfound parsers
- All error states implemented
- Settings screen: edit profile, update API key, sign out
- Transition animations
- Extension icon design
- README + screenshots

### Phase 6 — Publish (Week 3–4)
- Chrome Web Store listing
- Privacy policy page (GitHub Pages, free)
- Screenshots + promotional tile
- Submit for review (~3–5 business days)

---

## 11. Security Considerations

| Area | Approach |
|------|---------|
| API key storage | `chrome.storage.local` — sandboxed per extension, not accessible to web pages |
| OAuth token | Managed by Chrome Identity API; never stored in extension code |
| No eval() | MV3 disallows it; we never use it |
| CSP | Strict `script-src 'self'` in manifest — no inline scripts |
| Data sent externally | Only: (1) user email to Google OAuth, (2) prompt to Gemini API. Nothing else. |
| No analytics | v1 has zero analytics or tracking |
| HTTPS only | All external calls use HTTPS; enforced by Chrome |

---

## 12. Testing Strategy

| Test Type | Tool | Coverage |
|-----------|------|---------|
| Unit tests (parsers, utils) | Vitest | Parsers for each job site, URL builder, prompt builder |
| Component tests | React Testing Library | Each screen renders correctly |
| E2E (manual) | Chrome DevTools | Full sign-in → generate → open in Gmail flow |
| API mocking | MSW (Mock Service Worker) | Mock Gemini responses in dev/test |

---

## 13. Dependencies (package.json summary)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.5.0",
    "lucide-react": "^0.383.0"
  },
  "devDependencies": {
    "@types/chrome": "^0.0.268",
    "@types/react": "^18.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vite-plugin-web-extension": "^4.0.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "vitest": "^1.0.0",
    "@testing-library/react": "^14.0.0"
  }
}
```

---

*Document owned by: Engineering Team*  
*Next review: Sprint 1 kickoff*
