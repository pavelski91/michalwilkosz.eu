/**
 * MICHAŁ WILKOSZ — michalwilkosz.eu
 * js/main.js — vanilla JS, zero zależności, zero build stepu.
 *
 * Spis treści:
 *   1. Konfiguracja endpointów (do podłączenia później)
 *   2. Nagłówek — zmiana stanu przy scrollu
 *   3. Menu mobilne (overlay pełnoekranowy)
 *   4. Reveal przy scrollu (IntersectionObserver)
 *   5. Subtelny parallax (tylko desktop, wyłączony przy reduced-motion)
 *   6. Disclosure "Czytaj więcej" (O mnie + Szybex)
 *   6b. Dot pagination dla poziomych swipe-list (Szybex, Zasady, Obszary)
 *   8. Obsługa formularzy (newsletter + kontakt)
 *   9. Rok w stopce
 *   10. Bootstrap
 */

(function () {
  "use strict";

  /* --------------------------------------------------------------------
   * 1. KONFIGURACJA ENDPOINTÓW
   * Puste stringi = tryb podglądu (formularz waliduje i pokazuje success,
   * ale nic nie wysyła). Podłącz tu docelowy adres API, gdy będzie gotowy
   * (Mailchimp / ConvertKit / Brevo / własny backend / Formspree itp.).
   * Nie hardkodujemy konkretnego dostawcy — patrz brief, sekcja 13 i 20.
   * ------------------------------------------------------------------ */
  const ENDPOINTS = {
    newsletter: "/api/newsletter.php", // MailerLite — patrz api/newsletter.php
    contact: "/api/send-mail.php", // SMTP (PHPMailer) — patrz api/send-mail.php
  };

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* --------------------------------------------------------------------
   * 2. NAGŁÓWEK — zmiana stanu przy scrollu
   * ------------------------------------------------------------------ */
  function initHeaderScroll() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const updateHeaderState = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 80);
    };

    updateHeaderState();
    window.addEventListener("scroll", updateHeaderState, { passive: true });
  }

  /* --------------------------------------------------------------------
   * 3. MENU MOBILNE
   * ------------------------------------------------------------------ */
  function initMobileNav() {
    const toggle = document.getElementById("menuToggle");
    const nav = document.getElementById("mobileNav");
    const main = document.getElementById("main");
    const footer = document.querySelector(".site-footer");
    if (!toggle || !nav) return;

    // Gdy overlay jest otwarty, reszta strony jest wyłączona z fokusu/czytników
    // ekranu (inert + aria-hidden), żeby Tab nie „wyciekał" pod spód.
    const setBackgroundInert = (isInert) => {
      [main, footer].forEach((el) => {
        if (!el) return;
        if (isInert) {
          el.setAttribute("inert", "");
          el.setAttribute("aria-hidden", "true");
        } else {
          el.removeAttribute("inert");
          el.removeAttribute("aria-hidden");
        }
      });
    };

    const openNav = () => {
      nav.dataset.state = "open";
      toggle.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      setBackgroundInert(true);
      const firstLink = nav.querySelector("a");
      if (firstLink) firstLink.focus();
    };

    const closeNav = () => {
      nav.dataset.state = "closed";
      toggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      setBackgroundInert(false);
      toggle.focus();
    };

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      isOpen ? closeNav() : openNav();
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeNav);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.dataset.state === "open") closeNav();
    });
  }

  /* --------------------------------------------------------------------
   * 4. REVEAL PRZY SCROLLU
   * ------------------------------------------------------------------ */
  function initRevealAnimations() {
    const targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );

    targets.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------
   * 5. SUBTELNY PARALLAX (desktop, opt-out przy reduced-motion)
   * ------------------------------------------------------------------ */
  function initParallax() {
    if (prefersReducedMotion || window.innerWidth < 900) return;
    const targets = document.querySelectorAll(".parallax");
    if (!targets.length) return;

    let ticking = false;

    const update = () => {
      targets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const progress = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        const clamped = Math.max(-1, Math.min(1, progress));
        el.style.transform = `translateY(${clamped * -24}px)`;
      });
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    update();
  }

  /* --------------------------------------------------------------------
   * 6. DISCLOSURE "CZYTAJ WIĘCEJ" (sekcja Szybex)
   * Prosty editorial disclosure: button z aria-expanded/aria-controls,
   * animacja przez max-height (mierzony scrollHeight, nie zgadywany) +
   * opacity. Bez JS treść zostaje po prostu zwinięta (button nic nie robi) —
   * reszta strony nie zależy od tej funkcji, więc to akceptowalny fallback.
   * ------------------------------------------------------------------ */
  function initDisclosure(toggleId, contentId) {
    const toggle = document.getElementById(toggleId);
    const content = document.getElementById(contentId);
    if (!toggle || !content) return;

    const label = toggle.querySelector(".disclosure__label");
    // Zamknięty label = to, co faktycznie stoi w HTML (nie hardkodowany
    // "Czytaj więcej") — initDisclosure jest reużywany dla About ("Poznaj
    // moją historię") i Szybex ("Czytaj więcej"), więc każda instancja musi
    // wracać do WŁASNEGO oryginalnego tekstu po zwinięciu.
    const closedLabel = label ? label.textContent : "";
    // Ikona (↓) nie zmienia znaku w JS — CSS obraca ją o 180° na podstawie
    // aria-expanded, więc zmiana samego tekstu tutaj podwójnie odwracałaby
    // strzałkę (raz przez JS, raz przez CSS transform).

    const settleAfterTransition = (onEnd) => {
      const handler = (event) => {
        if (event.propertyName !== "max-height") return;
        content.removeEventListener("transitionend", handler);
        onEnd();
      };
      content.addEventListener("transitionend", handler);
    };

    const open = () => {
      content.hidden = false;
      content.style.maxHeight = "0px";
      // Podwójny rAF: przeglądarka musi „zobaczyć" stan 0px zanim zmienimy
      // na docelową wysokość, inaczej transition się nie uruchomi.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          content.classList.add("is-open");
          content.style.maxHeight = `${content.scrollHeight}px`;
        });
      });
      settleAfterTransition(() => {
        content.style.maxHeight = "none"; // nie tnij treści przy zmianie rozmiaru okna
      });
      toggle.setAttribute("aria-expanded", "true");
      if (label) label.textContent = "Zwiń";
    };

    const close = () => {
      content.style.maxHeight = `${content.scrollHeight}px`;
      requestAnimationFrame(() => {
        content.classList.remove("is-open");
        content.style.maxHeight = "0px";
      });
      settleAfterTransition(() => {
        content.hidden = true;
        content.style.maxHeight = "";
      });
      toggle.setAttribute("aria-expanded", "false");
      if (label) label.textContent = closedLabel;
    };

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      isOpen ? close() : open();
    });
  }

  /* --------------------------------------------------------------------
   * 6b. DOT PAGINATION DLA POZIOMYCH SWIPE-LIST (Szybex timeline, Zasady,
   * Obszary) — jeden reużywalny komponent zamiast tekstowego licznika
   * "01 / 05". Generuje przyciski-kropki, aktualizuje aria-current na
   * scroll (element najbliższy lewej krawędzi kontenera = "aktywny"),
   * klik w kropkę scrolluje do odpowiedniego slajdu.
   * ------------------------------------------------------------------ */
  function initCarouselDots(containerId, itemSelector, dotsId) {
    const container = document.getElementById(containerId);
    const dotsWrap = document.getElementById(dotsId);
    if (!container || !dotsWrap) return;

    const items = Array.from(container.querySelectorAll(itemSelector));
    if (!items.length) return;

    // Kontener z ujemnym marginesem + scroll-padding-left (bleed do krawędzi
    // viewportu, patrz CSS) potrafi wystartować z scrollLeft > 0 zamiast 0
    // przy tej kombinacji z scroll-snap — wymuszamy poprawną pozycję startową.
    container.scrollLeft = 0;

    dotsWrap.innerHTML = "";
    const dots = items.map((item, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dots__dot";
      dot.setAttribute("aria-label", `Przejdź do slajdu ${index + 1}`);
      dot.addEventListener("click", () => {
        item.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "nearest",
          inline: "start",
        });
      });
      dotsWrap.appendChild(dot);
      return dot;
    });

    const setActive = (activeIndex) => {
      dots.forEach((dot, index) => {
        if (index === activeIndex) {
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
    };

    const update = () => {
      const containerLeft = container.getBoundingClientRect().left;
      let closestIndex = 0;
      let closestDistance = Infinity;
      items.forEach((item, index) => {
        const distance = Math.abs(item.getBoundingClientRect().left - containerLeft);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      setActive(closestIndex);
    };

    let ticking = false;
    container.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            update();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );

    update();
  }

  /* --------------------------------------------------------------------
   * 8. OBSŁUGA FORMULARZY (newsletter + kontakt)
   * ------------------------------------------------------------------ */
  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function setFormState(form, state) {
    form.dataset.state = state;
  }

  async function submitForm(form, endpointKey) {
    // Honeypot — jeśli wypełnione, to bot: udajemy sukces, nic nie wysyłamy.
    const honeypot = form.querySelector(".hp-field input");
    if (honeypot && honeypot.value) {
      setFormState(form, "success");
      return;
    }

    const submitBtn = form.querySelector('[type="submit"]');
    // Zmiana tekstu przycisku na czas wysyłki jest OPT-IN przez
    // data-submitting-label (obecnie tylko #contactForm) — newsletter nie
    // ma tego atrybutu, więc jego przycisk zachowuje się DOKŁADNIE tak jak
    // wcześniej (tylko disabled, bez zmiany tekstu).
    const submittingLabel = submitBtn ? submitBtn.dataset.submittingLabel : null;
    const originalLabel = submitBtn ? submitBtn.textContent : null;
    if (submitBtn) {
      submitBtn.disabled = true;
      if (submittingLabel) submitBtn.textContent = submittingLabel;
    }
    setFormState(form, "submitting");

    const endpoint = ENDPOINTS[endpointKey];
    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      if (!endpoint) {
        console.info(
          `[main.js] ENDPOINTS.${endpointKey} nie jest skonfigurowany — ` +
            "formularz działa w trybie podglądu (dane nie są nigdzie wysyłane). " +
            "Podłącz docelowy endpoint w js/main.js, aby aktywować realną wysyłkę."
        );
        await wait(500);
      } else {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error(`Odpowiedź serwera: ${response.status}`);
      }
      setFormState(form, "success");
      // Czyścimy pola po sukcesie — bez widocznego efektu na newsletterze
      // (jego pola i tak znikają pod success-state'em, patrz CSS
      // .form[data-state="success"] .form-fields{display:none}), ale
      // dokładnie to, o co prosi brief dla formularza kontaktowego.
      form.reset();
    } catch (error) {
      console.error("[main.js] Błąd wysyłki formularza:", error);
      setFormState(form, "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        if (submittingLabel && originalLabel !== null) submitBtn.textContent = originalLabel;
      }
    }
  }

  function initForm(formId, endpointKey) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      // Natywna walidacja HTML5 — dostępna, zlokalizowana przez przeglądarkę.
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      submitForm(form, endpointKey);
    });
  }

  /* --------------------------------------------------------------------
   * 8b. CZYSTE LINKI (bez #anchor w pasku adresu)
   * Kliknięcie w link do sekcji (#o-mnie, #kontakt, logo → #hero itd.) przewija
   * stronę tak samo jak natywny anchor, ale NIE dopisuje „#...” do adresu —
   * w pasku zostaje zawsze samo michalwilkosz.eu. Wejście z linku z hashem
   * (np. michalwilkosz.eu/#kontakt) też kończy się czystym adresem.
   * ------------------------------------------------------------------ */
  function initCleanAnchors() {
    const cleanUrl = () => {
      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    };

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest && event.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute("href");
      if (!href || href === "#") return;

      let id;
      try {
        id = decodeURIComponent(href.slice(1));
      } catch (e) {
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      // Logo / #hero → sam początek strony; reszta: to samo przewijanie co natywny anchor
      // (smooth z CSS, instant przy reduced-motion).
      if (id === "hero") {
        window.scrollTo({ top: 0 });
      } else {
        target.scrollIntoView({ block: "start" });
      }
      // Dostępność: fokus przechodzi do sekcji (skip-link, czytniki ekranu).
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      cleanUrl();
    });

    // Wejście z hashem w adresie: przeglądarka sama przewinie, my tylko sprzątamy adres.
    if (window.location.hash) {
      window.addEventListener("load", () => setTimeout(cleanUrl, 50), { once: true });
    }
  }

  /* --------------------------------------------------------------------
   * 9. ROK W STOPCE
   * ------------------------------------------------------------------ */
  function initFooterYear() {
    const el = document.getElementById("footerYear");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* --------------------------------------------------------------------
   * 9b. ZGODA NA COOKIES + GOOGLE ANALYTICS 4 + LINKEDIN INSIGHT TAG
   * GA4 i LinkedIn Insight Tag ładują się wyłącznie po kliknięciu "Akceptuję"
   * (przed zgodą nie ma żadnych połączeń z Google ani LinkedIn). Wybór jest
   * zapamiętany w localStorage; zmienić go można przyciskiem "Ustawienia
   * cookies" w stopce.
   * ------------------------------------------------------------------ */
  const GA_ID = "G-H74VMKLQQ9";
  const LINKEDIN_PARTNER_ID = "11524441";
  /* v2: zgoda obejmuje teraz także cele marketingowe (LinkedIn), więc wcześniejsze wybory (v1) wygasają */
  const CONSENT_KEY = "mw_cookie_consent_v2"; /* "granted" | "denied" */

  function readConsent() {
    try { return window.localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function saveConsent(v) {
    try { window.localStorage.setItem(CONSENT_KEY, v); } catch (e) { /* ignoruj */ }
  }

  function enableAnalytics() {
    window["ga-disable-" + GA_ID] = false;
    if (window.__mwGaLoaded) {
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    window.__mwGaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("consent", "update", { analytics_storage: "granted" });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  function disableAnalytics() {
    window["ga-disable-" + GA_ID] = true;
    if (window.__mwGaLoaded && window.gtag) {
      window.gtag("consent", "update", { analytics_storage: "denied" });
    }
    /* usuń cookies Google Analytics (_ga, _ga_<ID>) z hosta i domeny nadrzędnej */
    const host = window.location.hostname;
    const parts = host.split(".");
    const domains = ["", host, "." + host];
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    else domains.push("." + host);
    document.cookie.split(";").forEach(function (c) {
      const name = c.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid") {
        domains.forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
        });
      }
    });
  }

  function enableMarketing() {
    if (window.__mwLiLoaded) return;
    window.__mwLiLoaded = true;
    window._linkedin_partner_id = LINKEDIN_PARTNER_ID;
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(window._linkedin_partner_id);
    if (!window.lintrk) {
      window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
      window.lintrk.q = [];
    }
    const first = document.getElementsByTagName("script")[0];
    const s = document.createElement("script");
    s.type = "text/javascript";
    s.async = true;
    s.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
    first.parentNode.insertBefore(s, first);
  }

  function disableMarketing() {
    /* cookie pierwszej strony LinkedIn (li_fat_id) usuwamy; skrypt już załadowany w tej wizycie zatrzymuje przeładowanie */
    const host = window.location.hostname;
    const parts = host.split(".");
    const domains = ["", host, "." + host];
    if (parts.length > 2) domains.push("." + parts.slice(-2).join("."));
    document.cookie.split(";").forEach(function (c) {
      const name = c.split("=")[0].trim();
      if (name === "li_fat_id") {
        domains.forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
        });
      }
    });
    return !!window.__mwLiLoaded;
  }

  function showConsentBanner() {
    let notice = document.querySelector(".cookie-notice");
    if (notice) notice.remove();
    notice = document.createElement("div");
    notice.className = "cookie-notice on-dark";
    notice.setAttribute("role", "region");
    notice.setAttribute("aria-label", "Zgoda na pliki cookies");
    notice.innerHTML =
      '<p class="cookie-notice__text">Ta strona korzysta z plików cookies w celach statystycznych i marketingowych. ' +
      'Więcej informacji w <a href="cookies.html">Polityce cookies</a>.</p>' +
      '<div class="cookie-notice__actions">' +
      '<button type="button" class="btn btn--outline cookie-notice__btn" data-consent="denied">Odrzucam</button>' +
      '<button type="button" class="btn btn--primary cookie-notice__btn" data-consent="granted">Akceptuję</button>' +
      "</div>";
    document.body.appendChild(notice);
    window.setTimeout(function () { notice.classList.add("is-visible"); }, 50);
    notice.querySelectorAll("[data-consent]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const v = btn.getAttribute("data-consent");
        saveConsent(v);
        if (v === "granted") {
          enableAnalytics();
          enableMarketing();
        } else {
          disableAnalytics();
          /* jeśli LinkedIn był już załadowany w tej wizycie, przeładuj stronę, żeby go zatrzymać */
          if (disableMarketing()) { window.location.reload(); return; }
        }
        notice.classList.remove("is-visible");
        window.setTimeout(function () { notice.remove(); }, 400);
      });
    });
  }

  function initConsent() {
    const stored = readConsent();
    if (stored === "granted") {
      enableAnalytics();
      enableMarketing();
    } else if (stored === "denied") {
      disableAnalytics();
      disableMarketing();
    } else {
      window.setTimeout(showConsentBanner, 700);
    }
    document.querySelectorAll("[data-cookie-settings]").forEach(function (b) {
      b.addEventListener("click", showConsentBanner);
    });
  }

  /* --------------------------------------------------------------------
   * 10. BOOTSTRAP
   * ------------------------------------------------------------------ */
  function init() {
    initHeaderScroll();
    initMobileNav();
    initRevealAnimations();
    initParallax();
    initDisclosure("szybexToggle", "szybexMore");
    initDisclosure("aboutToggle", "aboutMore");
    initCarouselDots("szybexTimeline", ".timeline-anchor", "szybexTimelineDots");
    initCarouselDots("principlesList", ".principle", "principlesDots");
    initCarouselDots("obszaryCarousel", ".topic", "obszaryDots");
    initCarouselDots("praktykaList", ".praktyka-entry", "praktykaDots");
    initForm("newsletterForm", "newsletter");
    initForm("contactForm", "contact");
    initCleanAnchors();
    initFooterYear();
    initConsent();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
