/**
 * Decap CMS: maximaal één homepagina-affiche-pop-up.
 * Bij opslaan blijft enkel de laatst aangeduide pop-up actief.
 */
(function () {
  function isPopupOn(event) {
    return event && event.get && event.get("show_as_popup") === true;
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
          var next = event;
          var eventDate = event.get("date") || "";
          var eventEnd = event.get("date_end") || eventDate;
          // Vul ontbrekende van/tot in met eventdata als vangnet
          if (!next.get("popup_from") && eventDate) {
            next = next.set("popup_from", eventDate);
          }
          if (!next.get("popup_until") && eventEnd) {
            next = next.set("popup_until", eventEnd);
          }
          return next;
        }

        if (isPopupOn(event)) {
          return event.set("show_as_popup", false);
        }
        return event;
      });

      return data.set("events", nextEvents);
    },
  });
})();
