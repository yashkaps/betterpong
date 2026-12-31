// Runs at document_start so the page never flashes its original look.
// Every rule in refresh.css is scoped to html.omni-refresh, so removing that
// class restores the original page.
(() => {
  const OFF_KEY = "omniRefreshOff";
  const root = document.documentElement;

  // localStorage rather than chrome.storage: it can be read synchronously here,
  // and it means the extension needs no permissions.
  const isOff = () => {
    try { return localStorage.getItem(OFF_KEY) === "1"; } catch { return false; }
  };
  const setOff = (off) => {
    try { off ? localStorage.setItem(OFF_KEY, "1") : localStorage.removeItem(OFF_KEY); } catch {}
  };

  root.classList.toggle("omni-refresh", !isOff());

  // OmniPong picks the page with the `t` query parameter.
  const view = new URLSearchParams(location.search).get("t");
  if (view === "112") root.classList.add("omni-draw");

  function addToggle() {
    const menu = document.querySelector(".o-menu2");
    if (!menu) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "omni-toggle";
    const label = () => {
      button.textContent = isOff() ? "Use new look" : "Use original look";
    };
    button.addEventListener("click", () => {
      setOff(!isOff());
      root.classList.toggle("omni-refresh", !isOff());
      label();
    });
    label();
    menu.append(button);
  }

  // The row of "Event Results / Sort by ..." buttons doesn't show which is active.
  function markCurrentView() {
    if (!view) return;
    for (const button of document.querySelectorAll("input.omnipong_blue4")) {
      const target = button.getAttribute("onclick")?.match(/[?&]t=(\d+)/)?.[1];
      if (target === view) button.classList.add("omni-current");
    }
  }

  // Round-robin cells read "W<br>7,8,5" or "L<br>-7,-8,-5".
  function markResults() {
    if (view !== "112") return;
    for (const cell of document.querySelectorAll("td.omnipong td")) {
      const first = cell.firstChild;
      if (first?.nodeType !== Node.TEXT_NODE || first.nextSibling?.nodeName !== "BR") continue;
      const result = first.data.trim();
      if (result === "W") cell.classList.add("omni-win");
      else if (result === "L") cell.classList.add("omni-loss");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    addToggle();
    markCurrentView();
    markResults();
  });
})();
