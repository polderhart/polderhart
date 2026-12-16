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

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);

    return new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.async = true;
      script.onload = function () {
        if (!window.pdfjsLib) {
          reject(new Error("pdf.js niet beschikbaar"));
          return;
        }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      script.onerror = function () {
        reject(new Error("pdf.js laden mislukt"));
      };
      document.head.appendChild(script);
    });
  }

  function renderPdfPoster(url, container) {
    const loading = document.createElement("p");
    loading.className = "affiche-modal__pdf-loading";
    loading.textContent = "Affiche laden…";
    container.appendChild(loading);

    return loadPdfJs()
      .then(function (pdfjsLib) {
        return pdfjsLib.getDocument({ url: url }).promise;
      })
      .then(function (pdf) {
        return pdf.getPage(1);
      })
      .then(function (page) {
        const base = page.getViewport({ scale: 1 });
        const maxWidth = Math.min(
          container.clientWidth || Math.min(window.innerWidth - 48, 448),
          448
        );
        // Scherp genoeg voor retina, maar als poster (niet als documentviewer)
        const scale = (maxWidth * Math.min(window.devicePixelRatio || 1, 2)) / base.width;
        const viewport = page.getViewport({ scale: scale });
        const canvas = document.createElement("canvas");
        canvas.className = "affiche-modal__pdf-poster";
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", "Affiche");

        const ctx = canvas.getContext("2d");
        return page
          .render({ canvasContext: ctx, viewport: viewport })
          .promise.then(function () {
            if (loading.parentNode) loading.parentNode.removeChild(loading);
            container.appendChild(canvas);
          });
      })
      .catch(function () {
        if (loading.parentNode) loading.parentNode.removeChild(loading);
        const fallback = document.createElement("a");
        fallback.className = "affiche-modal__pdf-fallback btn";
        fallback.href = url;
        fallback.target = "_blank";
        fallback.rel = "noopener";
        fallback.textContent = "Bekijk affiche (PDF)";
        container.appendChild(fallback);
      });
  }

  function createCloseButton() {
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "affiche-modal__close";
    closeBtn.setAttribute("aria-label", "Sluiten");
    closeBtn.innerHTML =
      '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">' +
      '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" ' +
      'stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>' +
      "</svg>";
    return closeBtn;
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

    const closeBtn = createCloseButton();

    const body = document.createElement("div");
    body.className = "affiche-modal__body";

    if (isPdf(url)) {
      body.classList.add("affiche-modal__body--pdf");
      renderPdfPoster(safeUrl, body);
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
