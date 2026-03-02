
(function () {
  "use strict";


  /** @type {NodeListOf<HTMLElement>} All navigation links (top bar + quick-nav) */
  const allNavTriggers = document.querySelectorAll("[data-nav]");

  /** @type {NodeListOf<HTMLElement>} All page sections */
  const pages = document.querySelectorAll(".page");

  /** @type {NodeListOf<HTMLElement>} Top-bar nav links only (for active styling) */
  const topNavLinks = document.querySelectorAll("#navLinks .nav-link");

  /** @type {HTMLElement} Hamburger toggle button */
  const navToggle = document.getElementById("navToggle");

  /** @type {HTMLElement} The <ul> containing nav links */
  const navLinksContainer = document.getElementById("navLinks");



  /**
   * Navigate to a section by its ID string.
   * @param {string} sectionId — e.g. "home", "about", "schedule", "resume"
   */
  function navigateTo(sectionId) {
    /* 1. Validate that the target section exists */
    const targetPage = document.getElementById(sectionId);
    if (!targetPage) return;

    /* 2. Deactivate every page (hide + remove animation class) */
    pages.forEach((page) => {
      page.classList.remove("active");
      /* Reset animation so it replays on next activation */
      page.style.animation = "none";
    });

    /* 3. Activate the target page */
    // Force a reflow so the animation restarts cleanly
    void targetPage.offsetWidth;
    targetPage.style.animation = "";
    targetPage.classList.add("active");

    /* 4. Update active state on the top navbar links */
    topNavLinks.forEach((link) => {
      if (link.dataset.nav === sectionId) {
        link.classList.add("active");
      } else {
        link.classList.remove("active");
      }
    });

    /* 5. Close mobile menu if it's open */
    closeMobileMenu();

    /* 6. Update URL hash (without triggering a scroll jump) */
    history.replaceState(null, "", `#${sectionId}`);

    /* 7. Scroll to top of the page for the new section */
    window.scrollTo({ top: 0, behavior: "smooth" });
  }



  allNavTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();

      const targetSection = trigger.dataset.nav;
      if (targetSection) {
        navigateTo(targetSection);
      }
    });
  });




  /**
   * Close the mobile navigation drawer.
   */
  function closeMobileMenu() {
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navLinksContainer.classList.remove("open");
  }

  /**
   * Open / close the mobile navigation drawer.
   */
  function toggleMobileMenu() {
    const isOpen = navToggle.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navLinksContainer.classList.toggle("open");
  }

  navToggle.addEventListener("click", toggleMobileMenu);




  function handleInitialRoute() {
    const hash = window.location.hash.replace("#", "");
    const validSections = Array.from(pages).map((p) => p.id);

    if (hash && validSections.includes(hash)) {
      navigateTo(hash);
    } else {
      navigateTo("home");
    }
  }

  /* Run on DOM ready */
  handleInitialRoute();




  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      navigateTo(hash);
    }
  });



  document.addEventListener("click", (event) => {
    const isNavArea =
      navToggle.contains(event.target) ||
      navLinksContainer.contains(event.target);

    if (!isNavArea && navLinksContainer.classList.contains("open")) {
      closeMobileMenu();
    }
  });



  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navLinksContainer.classList.contains("open")) {
      closeMobileMenu();
      navToggle.focus();          /* Return focus to toggle       */
    }
  });


  const CALENDAR_EVENTS = {
    "2026-03-04": ["ICPC PDA"],
    "2026-03-05": ["ICPC PDA"],
    "2026-03-06": ["ICPC PDA"],
    "2026-03-07": ["ICPC PDA"],
    "2026-03-08": ["ICPC PDA"],
    // "2026-04-15": ["Example event", "Another event"],
  };

  /* ---- State ---- */
  const today   = new Date();
  let calYear   = today.getFullYear();
  let calMonth  = today.getMonth();        /* 0-indexed */
  let calEvents = CALENDAR_EVENTS;
  let selectedDateKey = null;

  /** Build a zero-padded "YYYY-MM-DD" key. */
  function dateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  /** Re-render the calendar grid for the current calYear / calMonth. */
  function renderCalendar() {
    const grid       = document.getElementById("calGrid");
    const monthLabel = document.getElementById("calMonthLabel");

    monthLabel.textContent = new Date(calYear, calMonth, 1).toLocaleString("default", {
      month: "long", year: "numeric",
    });

    grid.querySelectorAll(".cal-day").forEach((c) => c.remove());

    const firstWeekday = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth  = new Date(calYear, calMonth + 1, 0).getDate();

    /* Leading blank cells */
    for (let i = 0; i < firstWeekday; i++) {
      const blank = document.createElement("div");
      blank.className = "cal-day other-month";
      grid.appendChild(blank);
    }

    /* Day cells */
    for (let day = 1; day <= daysInMonth; day++) {
      const key  = dateKey(calYear, calMonth, day);
      const cell = document.createElement("div");
      cell.className   = "cal-day";
      cell.dataset.key = key;

      if (
        day      === today.getDate()    &&
        calMonth === today.getMonth()   &&
        calYear  === today.getFullYear()
      ) cell.classList.add("today");

      const numEl = document.createElement("div");
      numEl.className   = "cal-day-num";
      numEl.textContent = day;
      cell.appendChild(numEl);

      const dayEvents  = calEvents[key] || [];
      const maxVisible = 2;
      dayEvents.slice(0, maxVisible).forEach((evt) => {
        const pill = document.createElement("span");
        pill.className   = "cal-event-pill";
        pill.textContent = evt;
        cell.appendChild(pill);
      });
      if (dayEvents.length > maxVisible) {
        const more = document.createElement("span");
        more.className   = "cal-more";
        more.textContent = `+${dayEvents.length - maxVisible} more`;
        cell.appendChild(more);
      }

      cell.addEventListener("click", () => openModal(key));
      grid.appendChild(cell);
    }
  }

  /** Open the read-only event modal for a given date key. */
  function openModal(key) {
    selectedDateKey = key;
    const [y, m, d] = key.split("-").map(Number);
    document.getElementById("calModalTitle").textContent = new Date(y, m - 1, d)
      .toLocaleDateString("default", {
        weekday: "long", month: "long", day: "numeric", year: "numeric",
      });
    document.getElementById("calModal").classList.add("open");
    renderModalEvents();
  }

  /** Close the modal. */
  function closeModal() {
    document.getElementById("calModal").classList.remove("open");
    selectedDateKey = null;
  }

  /** Render the event list inside the modal (read-only). */
  function renderModalEvents() {
    const list  = document.getElementById("calModalEvents");
    const items = calEvents[selectedDateKey] || [];
    list.innerHTML = "";

    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.style.cssText = "font-size:0.85rem;color:var(--color-text-muted);text-align:center;padding:8px 0;";
      empty.textContent   = "No events scheduled.";
      list.appendChild(empty);
      return;
    }

    items.forEach((evt) => {
      const li   = document.createElement("li");
      li.className = "cal-modal-event-item";
      const span = document.createElement("span");
      span.textContent = evt;
      li.appendChild(span);
      list.appendChild(li);
    });
  }

  /* ---- Navigation listeners ---- */

  document.getElementById("calPrev").addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });

  document.getElementById("calNext").addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  document.getElementById("calModalCancel").addEventListener("click", closeModal);

  /* Close on overlay click */
  document.getElementById("calModal").addEventListener("click", (e) => {
    if (e.target === document.getElementById("calModal")) closeModal();
  });

  /* Close on Escape */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selectedDateKey) closeModal();
  });

  /* Initial render */
  renderCalendar();

})();
