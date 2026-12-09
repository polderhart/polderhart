/**
 * Homepagina-affiche pop-up
 * Toont maximaal één actieve agenda-affiche per browsersessie.
 * Zichtbaar tussen popup.from en popup.until (met eventdatum als fallback).
 */

(function () {
  const STORAGE_PREFIX = "polderhart-affiche-seen:";

  function isPdf(url) {
    return /\.pdf($|\?)/i.test(String(url || ""));
  }

  function isImage(url) {
    return /\.(jpe?g|png|gif|webp|avif|svg)($|\?)/i.test(String(url || ""));
  }

  function eventKey(event) {
    return String(event.date || "") + "|" + String(event.title || "");
  }

  function parseDay(raw, endOfDay) {
    if (!raw) return null;
    const day = String(raw).slice(0, 10);
    const d = new Date(day + (endOfDay ? "T23:59:59" : "T00:00:00"));
    return isNaN(d.getTime()) ? null : d;
  }

  function popupSettings(event) {
    const popup = event && event.popup;
    if (popup && typeof popup === "object") return popup;
    // Oude flat fields (compatibiliteit)
    return {
      enabled: event && event.show_as_popup === true,
      from: event && event.popup_from,
      until: event && event.popup_until,
    };
  }

  function isPopupEnabled(event) {
    return popupSettings(event).enabled === true;
  }

  function popupFromDate(event) {
    const popup = popupSettings(event);
    return parseDay(popup.from || event.date, false);
  }

  function popupUntilDate(event) {
    const popup = popupSettings(event);
    return parseDay(popup.until || event.date_end || event.date, true);
  }

  function isPopupVisibleNow(event) {
    const from = popupFromDate(event);
    const until = popupUntilDate(event);
    if (!from || !until) return false;
    const now = Date.now();
    return now >= from.getTime() && now <= until.getTime();
  }

  function wasSeen(event) {
    try {
      return sessionStorage.getItem(STORAGE_PREFIX + eventKey(event)) === "1";
    } catch (e) {
      return false;
    }
  }

  function markSeen(event) {
    try {
      sessionStorage.setItem(STORAGE_PREFIX + eventKey(event), "1");
    } catch (e) {
      /* ignore quota / private mode */
    }
  }

  function pickEvent(events) {
    return (events || [])
      .filter(function (event) {
        return (
          event &&
          isPopupEnabled(event) &&
          event.affiche &&
          isPopupVisibleNow(event) &&
          !wasSeen(event)
        );
      })
      .sort(function (a, b) {
        return new Date(a.date) - new Date(b.date);
      })[0];
  }

  function createModal(event) {
    const url = String(event.affiche);
    const safeUrl = encodeURI(url);
    const modal = document.createElement("div");
    modal.className = "affiche-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Affiche");

    const backdrop = document.createElement("div");
    backdrop.className = "affiche-modal__backdrop";

    const dialog = document.createElement("div");
    dialog.className = "affiche-modal__dialog";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "affiche-modal__close";
    closeBtn.setAttribute("aria-label", "Sluiten");
    closeBtn.textContent = "×";

    const body = document.createElement("div");
    body.className = "affiche-modal__body";

    if (isPdf(url)) {
      const frame = document.createElement("iframe");
      frame.className = "affiche-modal__pdf";
      frame.src = safeUrl;
      frame.title = "Affiche PDF";
      body.appendChild(frame);
    } else if (isImage(url)) {
      const img = document.createElement("img");
      img.className = "affiche-modal__image";
      img.src = safeUrl;
      img.alt = "Affiche";
      body.appendChild(img);
    } else {
      return null;
    }

    dialog.appendChild(closeBtn);
    dialog.appendChild(body);
    modal.appendChild(backdrop);
    modal.appendChild(dialog);
    return { modal: modal, closeBtn: closeBtn, backdrop: backdrop };
  }

  function openModal(event) {
    const parts = createModal(event);
    if (!parts) return;

    const previousFocus = document.activeElement;
    const { modal, closeBtn, backdrop } = parts;
    document.body.appendChild(modal);
    document.body.style.overflow = "hidden";
    closeBtn.focus();

    function close() {
      markSeen(event);
      document.removeEventListener("keydown", onKeyDown);
      if (modal.parentNode) modal.parentNode.removeChild(modal);
      document.body.style.overflow = "";
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    }

    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      e.preventDefault();
      closeBtn.focus();
    }

    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", onKeyDown);
  }

  function isHomePage() {
    const path = window.location.pathname;
    return path === "/" || path === "/index.html" || /\/index\.html$/i.test(path);
  }

  async function init() {
    if (!isHomePage()) return;

    let data;
    try {
      const res = await fetch("/content/agenda/events.json");
      if (!res.ok) return;
      data = await res.json();
    } catch (e) {
      return;
    }

    const event = pickEvent(data.events || []);
    if (!event) return;
    openModal(event);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
