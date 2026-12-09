# PitchLeaf — Product Requirements Document
**Version:** 1.0  
**Status:** Draft  
**Last Updated:** June 2026

---

## 1. Executive Summary

PitchLeaf is a Chrome extension that lets users compose and send context-aware emails — especially job/internship applications — directly from any webpage. The user lands on a job posting, opens PitchLeaf, and within seconds an AI-drafted email is ready in Gmail. No copy-pasting. No blank-page anxiety. No backend needed.

Everything runs on the free tier: Google Gemini API for AI generation, Chrome Identity API for sign-in, and Gmail's native compose URL for delivery.

---

## 2. Problem Statement

### 2.1 The Pain

Applying for jobs requires writing dozens of near-identical cover emails. Each one needs:
- Personalization to the role and company
- The applicant's background woven in naturally
- A professional tone that doesn't sound robotic

Most people write these from scratch every time, or copy the same generic email and forget to change the company name.

### 2.2 The Friction

Even with AI tools available, the workflow is broken:
1. Open job posting
2. Switch to ChatGPT or another AI
3. Copy-paste job description
4. Prompt for an email
5. Copy the output
6. Open Gmail
7. Paste and format

That's 7 steps. PitchLeaf makes it 2: open extension → click "Open in Gmail."

### 2.3 Scope Beyond Jobs

Not every email is a job application. PitchLeaf also handles general "I need to email someone about X" scenarios where the user wants AI help drafting the message from whatever page they're currently on.

---

## 3. Target Users

### Primary: Active Job Seekers
- College students applying for internships
- Recent graduates applying for entry-level roles
- Professionals switching jobs
- Freelancers reaching out to potential clients

### Secondary: Power Email Users
- Startup founders sending cold outreach
- Professionals who email frequently and want an AI co-pilot

### Demographics
- Age: 18–35
- Comfortable with browser extensions
- Already uses Gmail as their primary email
- Likely in India (Naukri, Internshala, LinkedIn Jobs) or globally (Indeed, Glassdoor)

---

## 4. User Personas

### Persona A — Priya, Final Year Student
> "I'm applying to 15 companies this month. Writing a fresh email every time is exhausting. I just want something that sounds like *me* but doesn't take 20 minutes."

- Needs: fast, personalized, doesn't sound AI-generated
- Pain: forgets to change the company name in templated emails
- Device: MacBook, Chrome browser

### Persona B — Rohan, Software Engineer (2 YOE)
> "I'm exploring new opportunities but still at my current job. I need quick, professional emails I can send on a lunch break."

- Needs: professional tone, quick workflow, mobile support later
- Pain: context-switching between browser tabs breaks his focus
- Device: Work laptop, multiple tabs always open

---

## 5. Core User Stories

| ID | As a... | I want to... | So that... |
|----|---------|--------------|------------|
| US-01 | New user | Sign in with my Google account | The AI knows who I am and personalizes emails |
| US-02 | New user | Set up my profile (name, skills, background) | Every AI email uses my actual experience |
| US-03 | Job seeker | Open the extension on a job posting | The AI detects the role, company, and requirements automatically |
| US-04 | Job seeker | Enter the recruiter's email address | The email goes to the right person |
| US-05 | User | Click "Generate" and see an AI-drafted email | I start from something good, not a blank page |
| US-06 | User | Edit the AI draft before sending | I can tweak wording or add personal details |
| US-07 | User | Click "Open in Gmail" | Gmail opens pre-filled with the email, ready to send |
| US-08 | General user | Use PitchLeaf on any webpage (not just job sites) | I can email anyone about anything with AI help |
| US-09 | Returning user | See my past email drafts | I can reference what I sent before |
| US-10 | User | Choose the email tone | I can pick Professional, Enthusiastic, or Concise |

---

## 6. Feature Requirements

### 6.1 MVP Features (v1.0)

#### F-01: Google Sign-In
- Users sign in via Google OAuth using Chrome Identity API
- Extension stores display name and email address locally
- No backend, no server — auth token stored in `chrome.storage.local`
- One-time sign-in; session persists until user signs out

#### F-02: Profile Setup
- After first sign-in, user completes a one-time profile:
  - Full name (pre-filled from Google)
  - Current role or student status (e.g., "Final year B.Tech CSE student", "2-year SWE at Infosys")
  - Top 3–5 skills (free text or tag input)
  - Brief background blurb (2–3 sentences; user writes or AI helps)
- Stored in `chrome.storage.local`
- Editable later from Settings

#### F-03: Page Context Extraction
- Content script runs on all pages
- Detects and extracts (best-effort):
  - Page title
  - Meta description
  - Job-specific fields: role title, company name, location, requirements, posted-by info
  - Supported job sites with dedicated parsers: LinkedIn Jobs, Indeed, Glassdoor, Internshala, Naukri, AngelList/Wellfound
  - Fallback: raw page title + meta for all other pages
- Extracted context is passed to the popup when it opens

#### F-04: Email Composition UI
- Popup opens with a clean compose form
- Fields:
  - **To** (recipient email — required)
  - **Subject** (pre-suggested by AI, editable)
  - **Purpose/Topic** (short free-text, e.g., "Apply for React Developer internship")
  - **Tone** selector: Professional / Enthusiastic / Concise
- Detected context shown as a collapsible "Context Chip" (e.g., "📍 Detected: React Developer @ Flipkart")
- "Generate Email" button

#### F-05: AI Email Generation
- Calls Google Gemini 1.5 Flash API (free tier)
- Prompt includes: user profile, page context, recipient email, tone, purpose
- Returns: subject line + email body
- Loading state with spinner during generation
- Error handling: rate limit, API key missing, network error

#### F-06: Draft Review & Edit
- Generated email shown in a scrollable preview pane
- Subject and body are both editable inline
- "Regenerate" button (with different tone/variation)
- Character count shown

#### F-07: Open in Gmail
- "Open in Gmail" button constructs a Gmail compose URL:
  `https://mail.google.com/mail/?view=cm&fs=1&to={email}&su={subject}&body={body}`
- Opens in a new tab
- User lands directly in Gmail with the email pre-filled
- User reviews and clicks Send in Gmail

#### F-08: Gemini API Key Setup
- User pastes their own Gemini API key (from aistudio.google.com)
- Stored securely in `chrome.storage.local`
- Setup screen shown on first use if no key is saved
- Link to get free API key provided in the setup screen
- Key can be updated/removed in Settings

---

### 6.2 v2 Features (Post-MVP)

| Feature | Description |
|---------|-------------|
| F-09: Email History | Last 10 generated emails stored locally, viewable from extension |
| F-10: Resume Context | User uploads/pastes resume; AI uses it for richer personalization |
| F-11: HR Email Detector | Content script attempts to extract HR or contact email from job posting |
| F-12: Follow-up Mode | Generate a follow-up email for a previous application |
| F-13: Multi-language | Generate emails in Hindi, Spanish, French based on user preference |
| F-14: Gmail API send | Optional: send directly from extension (requires Gmail OAuth scope) |
| F-15: Template Library | Save custom email templates for reuse |

---

## 7. Non-Functional Requirements

| Requirement | Target |
|-------------|--------|
| Popup load time | < 500ms |
| AI generation time | < 5 seconds (Gemini Flash) |
| Storage footprint | < 1MB local storage |
| Works offline? | Partial — UI loads; generation requires internet |
| Browser support | Chrome 100+ (Manifest V3) |
| Extension size | < 2MB unpacked |
| Privacy | No data sent to any server other than Gemini API |

---

## 8. Constraints & Assumptions

- **No backend:** All logic runs client-side inside the extension. No server, no database, no hosting cost.
- **Free AI:** User provides their own Gemini API key. Google's free tier gives 1,500 requests/day — more than enough for daily use.
- **Gmail only:** v1 supports Gmail. Other email clients (Outlook, Yahoo) are out of scope.
- **No Gmail API:** PitchLeaf does not read or send emails via API — it just opens a pre-filled Gmail compose window. This means no OAuth scope for mail data and no permissions risk.
- **Chrome only:** Firefox and Edge extensions are v2 scope.
- **English only:** v1 generates emails in English only.

---

## 9. Success Metrics

| Metric | Target (30 days post-launch) |
|--------|-------------------------------|
| Weekly Active Users | 500+ |
| Emails generated per DAU | ≥ 2 |
| "Open in Gmail" click rate | ≥ 75% of generations |
| Profile setup completion | ≥ 80% of sign-ups |
| Avg. generation rating (1–5) | ≥ 4.0 |
| Day-7 retention | ≥ 40% |

---

## 10. Out of Scope (v1)

- Sending emails directly (no Gmail API)
- Reading inbox or sent mail
- Mobile (Android/iOS) support
- Outlook, Yahoo Mail, or any non-Gmail email client
- Attachment handling
- Scheduling emails
- Team/shared accounts

---

## 11. Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Gemini API rate limit hit | Low | Show error message; suggest user wait or upgrade to paid tier |
| Gmail compose URL truncates long emails | Medium | Warn user if email > 1800 chars; Gmail URL has limits |
| Job site HTML changes break parser | Medium | Fallback to generic page title + meta extraction |
| User forgets to complete profile | High | Prompt to complete profile on every generation until done |
| API key leaked in extension storage | Low | Stored in chrome.storage.local (sandboxed per extension); advise user it's local-only |

---

*Document owned by: Product Team*  
*Next review: Before v1.0 release*
