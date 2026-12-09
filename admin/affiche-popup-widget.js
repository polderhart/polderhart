/**
 * Decap CMS: pop-up toggle + van/tot.
 * Datumvelden zijn alleen zichtbaar als de pop-up aan staat.
 *
 * Waarde: { enabled: boolean, from?: "YYYY-MM-DD", until?: "YYYY-MM-DD" }
 */
(function () {
  var h = CMS.h;

  function asObject(value) {
    if (!value) return { enabled: false, from: "", until: "" };
    if (typeof value.toJS === "function") value = value.toJS();
    return {
      enabled: value.enabled === true,
      from: value.from ? String(value.from).slice(0, 10) : "",
      until: value.until ? String(value.until).slice(0, 10) : "",
    };
  }

  function fieldStyle() {
    return {
      display: "block",
      width: "100%",
      marginTop: "0.75rem",
    };
  }

  function labelStyle() {
    return {
      display: "block",
      fontSize: "12px",
      fontWeight: 600,
      textTransform: "uppercase",
      letterSpacing: "0.02em",
      marginBottom: "0.35rem",
      color: "#3a3a3a",
    };
  }

  function hintStyle() {
    return {
      display: "block",
      marginTop: "0.35rem",
      fontSize: "12px",
      color: "#666",
      lineHeight: 1.4,
    };
  }

  var AffichePopupControl = CMS.createClass({
    handleEnabled: function (event) {
      var next = asObject(this.props.value);
      next.enabled = !!(event.target && event.target.checked);
      if (!next.enabled) {
        next.from = "";
        next.until = "";
      }
      this.props.onChange(next);
    },

    handleDate: function (key, event) {
      var next = asObject(this.props.value);
      next[key] = event.target.value || "";
      this.props.onChange(next);
    },

    render: function () {
      var value = asObject(this.props.value);
      var forID = this.props.forID;
      var className = this.props.classNameWrapper;

      return h(
        "div",
        { id: forID, className: className },
        h(
          "label",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              cursor: "pointer",
              userSelect: "none",
            },
          },
          h("input", {
            type: "checkbox",
            checked: value.enabled,
            onChange: this.handleEnabled,
            style: { width: "1.1rem", height: "1.1rem" },
          }),
          h(
            "span",
            null,
            "Affiche tonen als pop-up op de homepagina"
          )
        ),
        h(
          "span",
          { style: hintStyle() },
          "Er mag maar één pop-up tegelijk actief zijn. Bij opslaan worden andere pop-ups automatisch uitgeschakeld."
        ),
        value.enabled
          ? h(
              "div",
              { style: { marginTop: "1rem" } },
              h(
                "div",
                { style: fieldStyle() },
                h("label", { style: labelStyle(), htmlFor: forID + "-from" }, "Pop-up zichtbaar van"),
                h("input", {
                  id: forID + "-from",
                  type: "date",
                  value: value.from,
                  onChange: this.handleDate.bind(this, "from"),
                  className: className,
                  style: { width: "100%", maxWidth: "16rem" },
                }),
                h(
                  "span",
                  { style: hintStyle() },
                  "Vanaf wanneer de pop-up op de homepage mag verschijnen. Leeg = eventdatum."
                )
              ),
              h(
                "div",
                { style: fieldStyle() },
                h("label", { style: labelStyle(), htmlFor: forID + "-until" }, "Pop-up zichtbaar tot"),
                h("input", {
                  id: forID + "-until",
                  type: "date",
                  value: value.until,
                  onChange: this.handleDate.bind(this, "until"),
                  className: className,
                  style: { width: "100%", maxWidth: "16rem" },
                }),
                h(
                  "span",
                  { style: hintStyle() },
                  "Tot wanneer de pop-up zichtbaar blijft. Leeg = einddatum of eventdatum."
                )
              )
            )
          : null
      );
    },
  });

  function AffichePopupPreview() {
    return h("div", null);
  }

  CMS.registerWidget("affiche-popup", AffichePopupControl, AffichePopupPreview);
})();
