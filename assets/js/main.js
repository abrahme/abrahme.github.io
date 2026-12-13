/*
 * Light/dark theme toggle.
 * With no saved choice the site follows the operating system setting (handled in
 * CSS). Clicking the toggle saves an explicit choice in localStorage; the inline
 * script in _layouts/default.html applies it before the first paint on every page.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var button = document.getElementById("theme-toggle");
  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function effectiveTheme() {
    var chosen = root.getAttribute("data-theme");
    if (chosen === "light" || chosen === "dark") return chosen;
    return systemDark.matches ? "dark" : "light";
  }

  function syncButton() {
    button.setAttribute("aria-pressed", String(effectiveTheme() === "dark"));
  }

  if (!button) return;

  button.hidden = false;
  syncButton();

  button.addEventListener("click", function () {
    var next = effectiveTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch (e) {
      /* Storage unavailable (e.g. private mode): the choice lasts for this page only. */
    }
    syncButton();
  });

  // Keep the button state right if the OS theme changes while the page is open.
  systemDark.addEventListener("change", syncButton);
})();
