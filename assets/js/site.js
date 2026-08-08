/* =========================================================================
   Architecture Practice Lab — site behaviour
   -------------------------------------------------------------------------
   Two jobs: the narrow-viewport navigation toggle, and the footer year.

   Deliberately not here: the activity listings. The reference project
   fetched data/catalogue.json at runtime and rendered the cards from it,
   which meant the listing was blank when the page was opened over file://
   (fetch rejects there in every current browser), blank with scripting off,
   and a repository-relative dependency that had to be specially excluded
   from every exported activity.

   Here the listings are written into the pages at build time by
   scripts/build-pages.py. data/catalogue.json still exists and is still
   generated, but it is a machine-readable index for anyone who wants one
   rather than something the site needs in order to work.

   The consequence worth knowing: with JavaScript unavailable, everything on
   this site is readable and every activity is reachable. Only the activities
   themselves need scripting, and each says so.
   ========================================================================= */

(function (global) {
  "use strict";

  var doc = global.document;

  /* -----------------------------------------------------------------------
     Navigation
     -----------------------------------------------------------------------
     The toggle exists only below the breakpoint. Above it the navigation is
     always visible and the button must not merely be invisible — it must be
     out of the accessibility tree and out of the tab order, or a keyboard
     user tabs onto a control that does nothing. That invariant lives in one
     function, render(), so it cannot drift.
     --------------------------------------------------------------------- */

  function initNavigation() {
    var toggle = doc.querySelector("[data-nav-toggle]");
    var nav = doc.querySelector("[data-site-nav]");
    if (!toggle || !nav) { return; }

    var open = false;

    function isCompact() {
      return global.matchMedia("(max-width: 60em)").matches;
    }

    function render() {
      var compact = isCompact();
      toggle.hidden = !compact;
      if (!compact) {
        // Expanded layout: the list is simply shown, and the button is gone.
        nav.hidden = false;
        toggle.setAttribute("aria-expanded", "false");
        open = false;
        return;
      }
      nav.hidden = !open;
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    toggle.addEventListener("click", function () {
      open = !open;
      render();
      if (open) {
        var first = nav.querySelector("a");
        if (first) { first.focus(); }
      }
    });

    /* Following a link closes the menu. Without this, an in-page anchor
       leaves the menu covering the thing it just scrolled to. */
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a") && isCompact()) {
        open = false;
        render();
      }
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && open) {
        open = false;
        render();
        toggle.focus();
      }
    });

    /* Re-render when the viewport may have crossed the breakpoint, so the
       button cannot be left in the wrong state by a resize or a rotation. */
    if (typeof global.matchMedia === "function") {
      var query = global.matchMedia("(max-width: 60em)");
      if (typeof query.addEventListener === "function") {
        query.addEventListener("change", render);
      } else if (typeof query.addListener === "function") {
        query.addListener(render);          // Safari < 14
      }
    }

    render();
  }

  /* -----------------------------------------------------------------------
     Footer year
     -----------------------------------------------------------------------
     Written into the markup at build time as well, so the page is correct
     with scripting off. This only keeps it correct on a page that has been
     sitting in a cache since December.
     --------------------------------------------------------------------- */

  function initFooterYear() {
    var slots = doc.querySelectorAll("[data-current-year]");
    if (!slots.length) { return; }
    var year = String(new Date().getFullYear());
    Array.prototype.forEach.call(slots, function (slot) {
      slot.textContent = year;
    });
  }

  function init() {
    initNavigation();
    initFooterYear();
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
