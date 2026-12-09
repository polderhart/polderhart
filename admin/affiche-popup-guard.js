/**
 * Decap CMS: maximaal één homepagina-affiche-pop-up.
 * Bij opslaan blijft enkel de laatst aangeduide pop-up actief.
 */
(function () {
  function getPopup(event) {
    if (!event || !event.get) return null;
    return event.get("popup");
  }

  function isPopupOn(event) {
    var popup = getPopup(event);
    if (popup && popup.get) return popup.get("enabled") === true;
    // Oude flat field
    return event && event.get && event.get("show_as_popup") === true;
  }

  function disablePopup(event) {
    var popup = getPopup(event);
    if (popup && popup.set) {
      return event.set("popup", popup.set("enabled", false));
    }
    if (event.get("show_as_popup") === true) {
      return event.set("show_as_popup", false);
    }
    return event;
  }

  function ensurePopupDates(event) {
    var popup = getPopup(event);
    if (!popup || !popup.set) return event;

    var eventDate = event.get("date") || "";
    var eventEnd = event.get("date_end") || eventDate;
    var next = popup;

    if (!next.get("from") && eventDate) {
      next = next.set("from", eventDate);
    }
    if (!next.get("until") && eventEnd) {
      next = next.set("until", eventEnd);
    }

    return next === popup ? event : event.set("popup", next);
  }

  CMS.registerEventListener({
    name: "preSave",
    handler: function (params) {
      var entry = params.entry;
      var data = entry.get("data");
      if (!data || !data.get) return data;

      var events = data.get("events");
      if (!events || typeof events.map !== "function") return data;

      var popupIndexes = [];
      events.forEach(function (event, index) {
        if (isPopupOn(event)) popupIndexes.push(index);
      });

      if (popupIndexes.length === 0) return data;

      // Behoud de laatste aangeduide pop-up in de lijst
      var keepIndex = popupIndexes[popupIndexes.length - 1];

      var nextEvents = events.map(function (event, index) {
        if (!event || typeof event.set !== "function") return event;

        if (index === keepIndex) {
          return ensurePopupDates(event);
        }

        if (isPopupOn(event)) {
          return disablePopup(event);
        }
        return event;
      });

      return data.set("events", nextEvents);
    },
  });
})();
