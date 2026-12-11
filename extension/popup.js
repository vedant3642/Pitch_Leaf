// PitchLeaf Popup Controller - Self-contained & CSP compliant

let currentContext = {
  role: "",
  company: "",
  detectedEmail: "",
  description: ""
};

let currentPersona = {
  name: "Priya Sharma",
  status: "Final year B.Tech CSE student at VIT",
  skills: "React, Next.js, TypeScript, Node.js, Tailwind",
  background: "Passionate about building fast interfaces and high-performance apps."
};

let selectedTone = "professional";
let personaSkillTags = currentPersona.skills.split(",").map((skill) => skill.trim()).filter(Boolean);

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  loadStoredPersona();
  setupEventListeners();
  scanActiveTab();
});

// 1. Theme handler
function initTheme() {
  const saved = localStorage.getItem("pitchleaf-ext-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = saved === "dark" || (!saved && prefersDark);
  applyTheme(isDark);
}

function applyTheme(isDark) {
  const sunIcon = document.getElementById("themeIconSun");
  const moonIcon = document.getElementById("themeIconMoon");
  if (isDark) {
    document.documentElement.classList.add("dark");
    if (sunIcon) sunIcon.classList.remove("hidden");
    if (moonIcon) moonIcon.classList.add("hidden");
  } else {
    document.documentElement.classList.remove("dark");
    if (sunIcon) sunIcon.classList.add("hidden");
    if (moonIcon) moonIcon.classList.remove("hidden");
  }
}

function renderSkillTags() {
  const container = document.getElementById("personaSkillsTags");
  if (!container) return;
  container.innerHTML = "";
  personaSkillTags.forEach((skill) => {
    const tag = document.createElement("span");
    tag.className = "skill-tag";
    tag.textContent = skill;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${skill}`);
    remove.addEventListener("click", () => {
      personaSkillTags = personaSkillTags.filter((item) => item !== skill);
      renderSkillTags();
    });
    tag.appendChild(remove);
    container.appendChild(tag);
  });
}

function addPersonaSkill() {
  const input = document.getElementById("personaSkillInput");
  if (!input) return;
  const skill = input.value.trim().replace(/,$/, "");
  if (skill && !personaSkillTags.some((item) => item.toLowerCase() === skill.toLowerCase())) {
    personaSkillTags.push(skill);
    renderSkillTags();
  }
  input.value = "";
}

function setPersonaForm() {
  document.getElementById("personaName").value = currentPersona.name || "";
  document.getElementById("personaStatus").value = currentPersona.status || "";
  document.getElementById("personaBackground").value = currentPersona.background || "";
  personaSkillTags = (currentPersona.skills || "").split(",").map((skill) => skill.trim()).filter(Boolean);
  renderSkillTags();
}

// Injected fallback function to directly execute on tab if message fails
function injectedPageExtractor() {
  function clean(str) {
    if (!str) return "";
    return str.replace(/\s+/g, " ").trim();
  }

  const url = window.location.href;
  const title = document.title || "";
  let role = "";
  let company = "";
  let location = "";
  let description = "";

  if (url.includes("linkedin.com")) {
    const roleSelectors = [
      ".job-details-jobs-unified-top-card__job-title",
      ".job-details-jobs-unified-top-card__job-title-link",
      ".jobs-unified-top-card__job-title",
      ".top-card-layout__title",
      ".jobs-details__main-content h1",
      "h1.t-24",
      "h1"
    ];
    for (const sel of roleSelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText.trim().length > 1) {
        const text = clean(el.innerText);
        if (!text.toLowerCase().includes("notifications") && !text.toLowerCase().includes("feed")) {
          role = text;
          break;
        }
      }
    }

    const companySelectors = [
      ".job-details-jobs-unified-top-card__company-name a",
      ".job-details-jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__company-name a",
      ".jobs-unified-top-card__company-name",
      ".topcard__flavor--black-link",
      ".topcard__flavor",
      "a[href*='/company/']"
    ];
    for (const sel of companySelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText.trim().length > 0) {
        const text = clean(el.innerText);
        if (text.length < 80 && !text.toLowerCase().includes("apply") && !text.toLowerCase().includes("follow")) {
          company = text;
          break;
        }
      }
    }

    const descSelectors = [
      "#job-details",
      ".jobs-description__content",
      ".jobs-box__html-content",
      ".show-more-less-html__markup",
      ".jobs-description"
    ];
    for (const sel of descSelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText.trim().length > 30) {
        description = clean(el.innerText).slice(0, 2000);
        break;
      }
    }

    if (!role || !company) {
      const titleMatch = title.match(/^(.*?)\s+at\s+(.*?)\s+[|\-]/i);
      if (titleMatch) {
        if (!role) role = clean(titleMatch[1]);
        if (!company) company = clean(titleMatch[2]);
      }
    }
  } else {
    const h1 = document.querySelector("h1");
    role = h1 ? clean(h1.innerText).slice(0, 80) : clean(title).slice(0, 80);
    const host = window.location.hostname.replace("www.", "").split(".")[0];
    company = host ? host.charAt(0).toUpperCase() + host.slice(1) : "Hiring Team";
  }

  const finalCompany = company || "Hiring Team";
  const compSlug = finalCompany.toLowerCase().replace(/[^a-z0-9]/g, "");

  return {
    url,
    title,
    role: role || clean(title).slice(0, 60),
    company: finalCompany,
    location,
    description,
    detectedEmail: `careers@${compSlug || "company"}.com`
  };
}

// 2. Scan Tab using Content Script + chrome.scripting fallback
function scanActiveTab() {
  const detectedLabel = document.getElementById("detectedJobTitle");
  if (detectedLabel) detectedLabel.textContent = "Scanning active tab...";

  if (typeof chrome === "undefined" || !chrome.tabs) {
    updateContextFields({
      role: "React Dev Intern",
      company: "Swiggy",
      detectedEmail: "hr@swiggy.in",
      location: "Bengaluru",
      description: "Looking for an enthusiastic React / TypeScript intern."
    });
    return;
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0] || !tabs[0].id) return;
    const tab = tabs[0];

    // Method A: Try sending message to content script
    chrome.tabs.sendMessage(tab.id, { action: "EXTRACT_PAGE_CONTEXT" }, (response) => {
      if (!chrome.runtime.lastError && response && response.success && response.context) {
        updateContextFields(response.context);
        return;
      }

      // Method B: If tab was loaded before extension reloaded, run executeScript
      if (chrome.scripting && chrome.scripting.executeScript) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: injectedPageExtractor
        }, (results) => {
          if (!chrome.runtime.lastError && results && results[0] && results[0].result) {
            updateContextFields(results[0].result);
          } else {
            // Fallback to tab title
            const fallbackRole = tab.title ? tab.title.split("|")[0].split("-")[0].trim() : "Software Engineer";
            updateContextFields({
              role: fallbackRole,
              company: "Hiring Team",
              detectedEmail: "careers@company.com",
              description: ""
            });
          }
        });
      }
    });
  });
}

function updateContextFields(ctx) {
  currentContext = ctx;
  const detectedLabel = document.getElementById("detectedJobTitle");
  if (detectedLabel) {
    detectedLabel.textContent = `${ctx.role} @ ${ctx.company}`;
  }
  const roleElem = document.getElementById("roleTitle");
  const compElem = document.getElementById("companyName");
  const emailElem = document.getElementById("recipientEmail");

  if (roleElem && ctx.role) roleElem.value = ctx.role;
  if (compElem && ctx.company) compElem.value = ctx.company;
  if (emailElem && ctx.detectedEmail) emailElem.value = ctx.detectedEmail;
}

// 3. Stored persona & Web App User Sync
async function loadStoredPersona() {
  const saved = localStorage.getItem("pitchleaf-persona");
  if (saved) {
    try {
      currentPersona = JSON.parse(saved);
      setPersonaForm();
    } catch (e) {
      console.log(e);
    }
  }

  // Also attempt to sync with the active session in PitchLeaf Web App
  try {
    const res = await fetch("https://pitch-leaf.vercel.app/api/profile");
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.profile && data.profile.name && data.profile.id !== "default") {
        currentPersona = {
          name: data.profile.name,
          status: data.profile.status || currentPersona.status,
          skills: data.profile.skills || currentPersona.skills,
          background: data.profile.background || currentPersona.background
        };
        setPersonaForm();
        localStorage.setItem("pitchleaf-persona", JSON.stringify(currentPersona));
      }
    }
  } catch (err) {
    // Web app might be idle
  }
  setPersonaForm();
}

// 4. Event listeners
function setupEventListeners() {
  // Open Web App Dashboard Button
  const openWebBtn = document.getElementById("openWebAppBtn");
  if (openWebBtn) {
    openWebBtn.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://pitch-leaf.vercel.app" });
    });
  }

  // Theme Toggle
  document.getElementById("themeToggle").addEventListener("click", () => {
    const isDark = document.documentElement.classList.contains("dark");
    applyTheme(!isDark);
    localStorage.setItem("pitchleaf-ext-theme", !isDark ? "dark" : "light");
  });

  // Rescan
  document.getElementById("rescanBtn").addEventListener("click", () => {
    scanActiveTab();
  });

  // Settings / Persona Views
  document.getElementById("settingsBtn").addEventListener("click", () => {
    setPersonaForm();
    showView("viewSettings");
  });
  document.getElementById("closeSettingsBtn").addEventListener("click", () => {
    showView("viewCompose");
  });
  document.getElementById("savePersonaBtn").addEventListener("click", () => {
    currentPersona = {
      name: document.getElementById("personaName").value,
      status: document.getElementById("personaStatus").value,
      skills: personaSkillTags.join(", "),
      background: document.getElementById("personaBackground").value,
    };
    localStorage.setItem("pitchleaf-persona", JSON.stringify(currentPersona));
    // Provider credentials are intentionally never stored in extension storage.
    showView("viewCompose");
  });
  document.getElementById("addPersonaSkillBtn").addEventListener("click", addPersonaSkill);
  document.getElementById("personaSkillInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === ",") { event.preventDefault(); addPersonaSkill(); }
  });

  // Tone Buttons
  document.querySelectorAll(".tone-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tone-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedTone = btn.getAttribute("data-tone") || "professional";
    });
  });

  // Generate Action
  document.getElementById("generateBtn").addEventListener("click", handleGenerate);
  document.getElementById("rerollBtn").addEventListener("click", handleGenerate);

  // 1-Click Compose in Gmail
  document.getElementById("openGmailBtn").addEventListener("click", () => {
    const to = document.getElementById("recipientEmail").value;
    const su = document.getElementById("draftSubject").value;
    const body = document.getElementById("draftBody").value;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(su)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, "_blank");
  });

  // Copy to Clipboard
  document.getElementById("copyBtn").addEventListener("click", () => {
    const su = document.getElementById("draftSubject").value;
    const body = document.getElementById("draftBody").value;
    navigator.clipboard.writeText(`Subject: ${su}\n\n${body}`);
    const lbl = document.getElementById("copyBtnLabel");
    lbl.textContent = "Copied to Clipboard!";
    setTimeout(() => {
      lbl.textContent = "Copy Pitch to Clipboard";
    }, 2000);
  });
}

function showView(viewId) {
  ["viewCompose", "viewLoading", "viewResult", "viewSettings"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
  const target = document.getElementById(viewId);
  if (target) target.classList.remove("hidden");
}

// 5. Connect directly to live backend / local LLM
async function handleGenerate() {
  const role = document.getElementById("roleTitle").value || currentContext.role;
  const company = document.getElementById("companyName").value || currentContext.company;
  const recipientEmail = document.getElementById("recipientEmail").value || currentContext.detectedEmail || "hiring@company.com";
  const purpose = document.getElementById("pitchPurpose").value || "Job application and portfolio introduction";

  showView("viewLoading");

  const cues = [
    "Reading requirements & matching skills...",
    "Aligning applicant background...",
    "Drafting subject line & portfolio highlights...",
    "Polishing pitch tone..."
  ];
  let cueIdx = 0;
  const cueInterval = setInterval(() => {
    cueIdx = (cueIdx + 1) % cues.length;
    const txt = document.getElementById("loadingStatusText");
    if (txt) txt.textContent = cues[cueIdx];
  }, 700);

  const payload = {
    userProfile: {
      name: currentPersona.name,
      status: currentPersona.status,
      skills: currentPersona.skills,
      background: currentPersona.background
    },
    recipientEmail,
    roleContext: role,
    companyContext: company,
    purpose,
    tone: selectedTone,
    requirementsContext: currentContext.description || "",
  };

  try {
    let result = null;

    // Try FastAPI Backend (port 8000)
    try {
      const res = await fetch("https://pitch-leaf-backend.onrender.com/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        result = await res.json();
      }
    } catch (backendErr) {
      console.log("FastAPI backend unavailable, trying Next.js API...", backendErr);
    }

    // Fallback: Next.js API route (port 3000)
    if (!result) {
      try {
        const res = await fetch("https://pitch-leaf.vercel.app/api/email/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userEmail: "priya@example.com",
            recipientEmail,
            roleContext: role,
            companyContext: company,
            purpose,
            tone: selectedTone
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.draft) result = data.draft;
        }
      } catch (nextErr) {
        console.log("Next.js API fallback error:", nextErr);
      }
    }

    // Fallback template if neither server is reachable
    if (!result || !result.subject) {
      result = {
        subject: `Application for ${role} — ${currentPersona.name}`,
        body: `Hi ${company} Hiring Team,\n\nI am writing to express my strong interest in the ${role} position. As a ${currentPersona.status} with hands-on experience in ${currentPersona.skills}, I would love the opportunity to contribute to your team.\n\n${purpose}\n\nI would welcome the opportunity to discuss how my skill set aligns with your needs.\n\nBest regards,\n${currentPersona.name}`
      };
    }

    clearInterval(cueInterval);
    document.getElementById("draftSubject").value = result.subject;
    document.getElementById("draftBody").value = result.body;
    showView("viewResult");
  } catch (err) {
    clearInterval(cueInterval);
    console.error(err);
    alert("Could not generate draft. Please check that backend or web dev server is running.");
    showView("viewCompose");
  }
}
