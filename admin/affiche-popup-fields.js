/**
 * Toon pop-up van/tot alleen als "Affiche tonen als pop-up" aan staat.
 */
(function () {
  var TOGGLE_RE = /affiche tonen als pop-up/i;
  var DATE_RE = /pop-up zichtbaar (van|tot)/i;

  function normalize(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function controlRoot(labelEl) {
    var node = labelEl.parentElement;
    var best = node;
    while (node && node !== document.body) {
      var inputs = node.querySelectorAll(
        'input, select, textarea, button, [role="switch"]'
      );
      var labels = node.querySelectorAll("label");
      // Een veld-wrapper: meestal 1 label + minstens 1 control
      if (labels.length === 1 && inputs.length >= 1) {
        best = node;
      }
      // Stop vóór een blok met meerdere agenda-velden
      if (labels.length > 3) break;
      node = node.parentElement;
    }
    return best;
  }

  function eventScope(fromEl) {
    var node = fromEl;
    while (node && node !== document.body) {
      var labels = node.querySelectorAll("label");
      var hasToggle = false;
      var hasTitle = false;
      for (var i = 0; i < labels.length; i++) {
        var t = normalize(labels[i].textContent);
        if (TOGGLE_RE.test(t)) hasToggle = true;
        if (/^titel\b/i.test(t) || t === "Titel") hasTitle = true;
      }
      if (hasToggle && hasTitle) return node;
      node = node.parentElement;
    }
    return document.body;
  }

  function isOn(toggleRoot) {
    if (!toggleRoot) return false;
    var checkbox = toggleRoot.querySelector('input[type="checkbox"]');
    if (checkbox) return !!checkbox.checked;
    var sw = toggleRoot.querySelector('[role="switch"]');
    if (sw) return sw.getAttribute("aria-checked") === "true";
    return false;
  }

  function sync() {
    var allLabels = document.querySelectorAll("label");
    var toggles = [];
    for (var i = 0; i < allLabels.length; i++) {
      if (TOGGLE_RE.test(normalize(allLabels[i].textContent))) {
        toggles.push(allLabels[i]);
      }
    }

    for (var t = 0; t < toggles.length; t++) {
      var toggleLabel = toggles[t];
      var scope = eventScope(toggleLabel);
      var toggleRoot = controlRoot(toggleLabel);
      var on = isOn(toggleRoot);

      var labels = scope.querySelectorAll("label");
      for (var j = 0; j < labels.length; j++) {
        if (!DATE_RE.test(normalize(labels[j].textContent))) continue;
        var root = controlRoot(labels[j]);
        if (root) root.style.display = on ? "" : "none";
      }
    }
  }

  var scheduled = null;
  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () {
      scheduled = null;
      sync();
    }, 30);
  }

  function start() {
    document.addEventListener("click", schedule, true);
    document.addEventListener("change", schedule, true);
    document.addEventListener("keyup", schedule, true);
    new MutationObserver(schedule).observe(document.body, {
      childList: true,
      subtree: true,
    });
    sync();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
