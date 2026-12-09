// PitchLeaf Content Script — Resilient Job & Company Scraper
// Supports LinkedIn (feed, jobs, collections), Internshala, Wellfound, Naukri, Glassdoor, Indeed

(() => {
  function clean(str) {
    if (!str) return "";
    return str.replace(/\s+/g, " ").trim();
  }

  function extractPageContext() {
    const url = window.location.href;
    const title = document.title || "";
    let role = "";
    let company = "";
    let location = "";
    let description = "";

    // 1. LINKEDIN COMPREHENSIVE SCRAPER
    if (url.includes("linkedin.com")) {
      // Role Title candidates across all LinkedIn views
      const roleSelectors = [
        ".job-details-jobs-unified-top-card__job-title",
        ".job-details-jobs-unified-top-card__job-title-link",
        ".jobs-unified-top-card__job-title",
        ".top-card-layout__title",
        ".jobs-details__main-content h1",
        "h1.t-24",
        "h1.jobs-unified-top-card__job-title",
        "h1.t-24--bold",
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

      // Company Name candidates
      const companySelectors = [
        ".job-details-jobs-unified-top-card__company-name a",
        ".job-details-jobs-unified-top-card__company-name",
        ".jobs-unified-top-card__company-name a",
        ".jobs-unified-top-card__company-name",
        ".topcard__flavor--black-link",
        ".topcard__flavor",
        ".top-card-layout__first-sub-headline a",
        ".jobs-details__main-content .app-aware-link",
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

      // Location candidates
      const locSelectors = [
        ".job-details-jobs-unified-top-card__bullet",
        ".jobs-unified-top-card__bullet",
        ".topcard__flavor--bullet",
        ".job-details-jobs-unified-top-card__workplace-type"
      ];
      for (const sel of locSelectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText.trim().length > 0) {
          location = clean(el.innerText);
          break;
        }
      }

      // Job Description (JD) candidates
      const descSelectors = [
        "#job-details",
        ".jobs-description__content",
        ".jobs-box__html-content",
        ".show-more-less-html__markup",
        ".jobs-description",
        "article.jobs-description__container"
      ];
      for (const sel of descSelectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText.trim().length > 30) {
          description = clean(el.innerText).slice(0, 2000);
          break;
        }
      }

      // Fallback: If title tag looks like "Role at Company | LinkedIn"
      if (!role || !company) {
        const titleMatch = title.match(/^(.*?)\s+at\s+(.*?)\s+[|\-]/i);
        if (titleMatch) {
          if (!role) role = clean(titleMatch[1]);
          if (!company) company = clean(titleMatch[2]);
        }
      }
    }
    // 2. INTERNSHALA
    else if (url.includes("internshala.com")) {
      const roleEl = document.querySelector(".heading_4_5.profile, .profile_heading, h1");
      const compEl = document.querySelector(".heading_6.company_name a, .company_name, .link_display_like_text");
      const locEl = document.querySelector(".location_link, #location_names");
      const descEl = document.querySelector(".internship_details, .job_description, .text-container");

      if (roleEl) role = clean(roleEl.innerText);
      if (compEl) company = clean(compEl.innerText);
      if (locEl) location = clean(locEl.innerText);
      if (descEl) description = clean(descEl.innerText).slice(0, 1500);
    }
    // 3. WELLFOUND / ANGELLIST
    else if (url.includes("wellfound.com") || url.includes("angel.co")) {
      const roleEl = document.querySelector("h1, [data-test='JobTitle']");
      const compEl = document.querySelector("[data-test='StartupName'], h2");
      const descEl = document.querySelector("[data-test='JobDescription'], .styles_description__");

      if (roleEl) role = clean(roleEl.innerText);
      if (compEl) company = clean(compEl.innerText);
      if (descEl) description = clean(descEl.innerText).slice(0, 1500);
    }
    // 4. NAUKRI
    else if (url.includes("naukri.com")) {
      const roleEl = document.querySelector(".jd-header-title, h1");
      const compEl = document.querySelector(".jd-header-comp-name a, .comp-name");
      const locEl = document.querySelector(".location, .loc");
      const descEl = document.querySelector(".dang-inner-html, .job-desc");

      if (roleEl) role = clean(roleEl.innerText);
      if (compEl) company = clean(compEl.innerText);
      if (locEl) location = clean(locEl.innerText);
      if (descEl) description = clean(descEl.innerText).slice(0, 1500);
    }
    // 5. INDEED / GLASSDOOR / GENERIC
    else {
      const h1 = document.querySelector("h1");
      role = h1 ? clean(h1.innerText).slice(0, 80) : clean(title).slice(0, 80);
      
      const host = window.location.hostname.replace("www.", "").split(".")[0];
      company = host ? host.charAt(0).toUpperCase() + host.slice(1) : "Hiring Team";

      const main = document.querySelector("main, article, #content") || document.body;
      description = main ? clean(main.innerText).slice(0, 1200) : "";
    }

    // Try finding email addresses on the page
    const bodyText = document.body ? document.body.innerText : "";
    const emailMatches = bodyText.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi);
    let detectedEmail = "";
    if (emailMatches && emailMatches.length > 0) {
      const filtered = emailMatches.filter(e => 
        !e.endsWith(".png") && 
        !e.endsWith(".jpg") && 
        !e.endsWith(".svg") && 
        !e.includes("example.com") &&
        !e.includes("sentry")
      );
      if (filtered.length > 0) detectedEmail = filtered[0];
    }

    const finalCompany = company || "Hiring Team";
    const compSlug = finalCompany.toLowerCase().replace(/[^a-z0-9]/g, "");

    return {
      url,
      title,
      role: role || "Software Engineer Intern",
      company: finalCompany,
      location: location || "Remote",
      description: description || "",
      detectedEmail: detectedEmail || `careers@${compSlug || "company"}.com`
    };
  }

  // Handle messages from Popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "EXTRACT_PAGE_CONTEXT") {
      try {
        const context = extractPageContext();
        sendResponse({ success: true, context });
      } catch (err) {
        sendResponse({ success: false, error: err.toString() });
      }
    }
    return true;
  });
})();
