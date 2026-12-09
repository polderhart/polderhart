/**
 * Decap CMS: maximaal één homepagina-affiche-pop-up.
 * Bij opslaan blijft enkel de laatst aangeduide pop-up actief.
 */
(function () {
  function popupEnabled(event) {
    if (!event || !event.get) return false;
    var popup = event.get("popup");
    if (popup && popup.get && popup.get("enabled") === true) return true;
    return event.get("show_as_popup") === true;
  }

  function disablePopup(event) {
    var popup = event.get("popup");
    if (popup && popup.set) {
      return event.set("popup", popup.set("enabled", false));
    }
    return event.set("show_as_popup", false);
  }

  function ensureDates(event) {
    var popup = event.get("popup");
    var eventDate = event.get("date") || "";
    var eventEnd = event.get("date_end") || eventDate;

    if (popup && popup.set) {
      var next = popup;
      if (!next.get("from") && eventDate) next = next.set("from", eventDate);
      if (!next.get("until") && eventEnd) next = next.set("until", eventEnd);
      return next === popup ? event : event.set("popup", next);
    }

    var nextEvent = event;
    if (!nextEvent.get("popup_from") && eventDate) {
      nextEvent = nextEvent.set("popup_from", eventDate);
    }
    if (!nextEvent.get("popup_until") && eventEnd) {
      nextEvent = nextEvent.set("popup_until", eventEnd);
    }
    return nextEvent;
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
        if (popupEnabled(event)) popupIndexes.push(index);
      });

      if (popupIndexes.length === 0) return data;

      var keepIndex = popupIndexes[popupIndexes.length - 1];

      var nextEvents = events.map(function (event, index) {
        if (!event || typeof event.set !== "function") return event;
        if (index === keepIndex) return ensureDates(event);
        if (popupEnabled(event)) return disablePopup(event);
        return event;
      });

      return data.set("events", nextEvents);
    },
  });
})();
