// Runs at document_start so the page never flashes its original look.
// Every rule that changes OmniPong's own elements is scoped to
// html.omni-refresh, so removing that class restores the original page.
(() => {
  const OFF_KEY = "omniRefreshOff";
  const FILTER_KEY = "omniRefreshFilters";
  const root = document.documentElement;

  // Page storage rather than chrome.storage: it can be read synchronously here,
  // and it means the extension needs no permissions.
  const isOff = () => {
    try { return localStorage.getItem(OFF_KEY) === "1"; } catch { return false; }
  };
  const setOff = (off) => {
    try { off ? localStorage.setItem(OFF_KEY, "1") : localStorage.removeItem(OFF_KEY); } catch {}
  };

  // OmniPong has no viewport tag, so phones draw it at desktop width and shrink it.
  // Computers ignore the tag. 980 is what phones use when there isn't one.
  const viewport = Object.assign(document.createElement("meta"), { name: "viewport" });

  function applyLook() {
    const on = !isOff();
    root.classList.toggle("omni-refresh", on);
    viewport.content = on ? "width=device-width, initial-scale=1" : "width=980";
    if (!viewport.isConnected) root.append(viewport);
  }

  // Every signed-in page has the same address with a scrambled code after it, so
  // the only way to tell them apart is the heading. Only these are restyled:
  // sign-in, payment, profile, password and anything unknown stay original.
  const isMembers = /^\/members\.asp$/i.test(location.pathname);
  const MEMBER_PAGES = [
    ["dashboard", /^(Entered|Upcoming|Finished) (Activities|Tournaments|Leagues|Camps)\b/],
    ["terms", /^You are about to enter the following /],
    ["events", / - Events$/],
    ["summary", / - Player Summary$/],
    ["results", / - Player Results$/],
    ["info", /^You are requesting to enter the following /],
    ["clubs", /^Current list of Clubs\b/],
    ["family", /^(Family Members can enter\b|Select a Family Member$)/],
    ["usatt", /^Please enter your USATT account number\b/],
    ["confirm", / - Withdraw$/],
  ];
  let memberPage = null;
  let upcomingTournaments = false;

  // Removing an event is headed by the event's name, so go by the question under it.
  const REMOVE_QUESTION = /^Do you really wish to remove this event from your entry\?$/;

  function findMemberPage() {
    // Wait until a heading has fully arrived before trusting its text.
    const headings = [...document.querySelectorAll("td.omnipong h3")]
      .filter((heading) => heading.nextSibling || document.readyState !== "loading")
      .map((heading) => heading.textContent.replace(/\s+/g, " ").trim());
    if (!headings.length) return false;
    memberPage = MEMBER_PAGES.find(([, pattern]) => pattern.test(headings[0]))?.[0]
      ?? (headings.some((text) => REMOVE_QUESTION.test(text)) ? "confirm" : null);
    if (!memberPage) return false;
    upcomingTournaments = headings[0].startsWith("Upcoming Tournaments");
    root.classList.add("omni-member", `omni-${memberPage}`);
    applyLook();
    return true;
  }

  // The sign-in page keeps its original look, which is tiny on a phone, so open it
  // zoomed in on the form. Focusing the box isn't enough: iOS only zooms on a tap.
  function showLogin() {
    const box = document.querySelector('form[action^="Members.asp" i] input[name="Login_Id"]');
    if (!box || isOff()) return;
    if (matchMedia("(hover: none)").matches && screen.width <= 600) {
      const column = box.closest("td");
      const scale = screen.width / (column.offsetWidth + 40);
      viewport.content = `width=980, initial-scale=${scale.toFixed(2)}`;
      root.append(viewport);
      requestAnimationFrame(() => scrollTo(0, column.getBoundingClientRect().top + scrollY));
    }
    box.focus({ preventScroll: true });
  }

  if (isMembers) {
    const observer = new MutationObserver(() => { if (findMemberPage()) observer.disconnect(); });
    observer.observe(document, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => {
      observer.disconnect();
      if (!memberPage && !findMemberPage()) showLogin();
    });
  } else {
    applyLook();
  }

  // OmniPong picks the page with the `t` query parameter.
  const view = new URLSearchParams(location.search).get("t");
  if (view === "112") root.classList.add("omni-draw");

  // Functions to run after switching between the new and original look.
  const onSwitch = [];

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function addToggle() {
    const menu = document.querySelector(".o-menu2");
    if (!menu) return;
    const button = el("button", { type: "button", className: "omni-toggle" });
    const label = () => {
      button.textContent = isOff() ? "Use new look" : "Use original look";
    };
    button.addEventListener("click", () => {
      setOff(!isOff());
      applyLook();
      label();
      for (const update of onSwitch) update();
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

  // The event list is one table with a heading row before each group.
  function markEntryEvents() {
    let group = "";
    for (const row of document.querySelectorAll("table.omnipong tr")) {
      const title = row.cells[2]?.nodeName === "TH" ? row.cells[2].textContent : "";
      if (title) {
        group = /not eligible/.test(title) ? "omni-ineligible" : /have entered/.test(title) ? "omni-entered" : "";
      }
      if (group) row.classList.add(group);
    }
  }

  function markSummary() {
    for (const row of document.querySelectorAll("table.omnipong tr")) {
      if (row.cells[0]?.textContent.trim() !== "Balance") continue;
      row.classList.add("omni-balance");
      const amount = parseFloat(row.cells[1]?.textContent.replace(/[^\d.-]/g, ""));
      if (amount > 0) row.classList.add("omni-due");
    }
  }

  // ---- Phones ----

  // On phones the stylesheet turns these tables into cards. It needs to know
  // what each one holds, which only the column headings say.
  const CARD_TABLES = [
    ["tournaments", /^Action\|List\|Name\b/],
    ["activities", /^Action\|Activity Name\b/],
    ["players", /\|(State\|Club|Club\|State)\|Ratings/],
    ["matches", /^Opponent\b/],
    ["places", /\|First Place\|/],
    ["entry", /^#\|(Action|Reason)\|/],
    ["people", /^Select\|Name\|/],
  ];

  const checkedTables = new WeakSet();

  function markCardTables() {
    if (isMembers && !memberPage) return;
    const loading = document.readyState === "loading";
    for (const table of document.querySelectorAll("table.omnipong")) {
      // A second row means the headings have fully arrived.
      if (checkedTables.has(table) || (loading && table.rows.length < 2)) continue;
      checkedTables.add(table);
      const headings = [...table.rows[0]?.cells ?? []].map((cell) => cell.textContent.trim()).join("|");
      const kind = CARD_TABLES.find(([, pattern]) => pattern.test(headings))?.[0];
      if (!kind) continue;
      table.classList.add("omni-cards", `omni-cards-${kind}`);
      if (/\|Club\|State\|/.test(headings)) table.classList.add("omni-club-first");
    }
    if (loading) return;
    for (const cell of document.querySelectorAll(".omni-cards-entry td")) {
      cell.classList.toggle("omni-blank", !cell.textContent.trim() && !cell.firstElementChild);
    }
  }

  // Mark tables as they arrive: the longest lists take several seconds to load.
  const tableObserver = new MutationObserver(markCardTables);
  tableObserver.observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", () => tableObserver.disconnect());

  // A draw too wide for the window scrolls by itself, so the buttons above it stay
  // put. With a mouse, also keep its bottom edge, and so its scrollbar, on screen.
  function fitDraw() {
    const draw = view === "112" && document.querySelector("td.omnipong > center ~ center");
    if (!draw) return;
    const fit = () => {
      draw.style.maxHeight = "";
      if (isOff() || matchMedia("(hover: none)").matches || draw.scrollWidth <= draw.clientWidth) return;
      const top = draw.getBoundingClientRect().top + scrollY;
      draw.style.maxHeight = `${Math.max(240, innerHeight - top - 56)}px`;
    };
    fit();
    addEventListener("resize", fit);
    onSwitch.push(fit);
  }

  // OmniPong opens its menu, and explains its short event names, on hover.
  function addTapSupport() {
    const menu = document.querySelector(".o-menu2 .dropdown");
    document.addEventListener("click", (event) => {
      const inMenu = event.target.closest(".dropbtn");
      menu?.classList.toggle("omni-open", !!inMenu && !menu.classList.contains("omni-open"));
      event.target.closest("table.omnipong :is(b, td)[title]")?.classList.toggle("omni-explain");
    });
  }

  // The signed-in sidebar sits above the page on phones, so keep only its first group open.
  function addAccountButton() {
    const line = document.querySelector('td.omnipong[width="130"] div.hr');
    if (!line?.parentElement.querySelector(".menu-header")) return;
    const button = el("button", { type: "button", className: "omni-more", textContent: "Account" });
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const open = line.parentElement.classList.toggle("omni-open");
      button.setAttribute("aria-expanded", String(open));
    });
    line.before(button);
  }

  // ---- Tournament list: filters and date order ----

  const STATES = {
    AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
    CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia",
    HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas",
    KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
    MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
    NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",
    NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
    OR: "Oregon", PA: "Pennsylvania", PR: "Puerto Rico", RI: "Rhode Island", SC: "South Carolina",
    SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
    WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  };
  const STATE_CODES = Object.fromEntries(Object.entries(STATES).map(([code, name]) => [name, code]));

  // Dates read "01/27/27 - 01/31/27" or "02/27/27".
  function startDate(text) {
    const match = text.match(/(\d\d)\/(\d\d)\/(\d\d)/);
    return match ? new Date(2000 + Number(match[3]), match[1] - 1, match[2]) : null;
  }

  // The public list has 8 columns, the signed-in one 5 and no level.
  const LISTS = {
    public: { columns: 8, name: 2, city: 3, date: 4, level: 7 },
    member: { columns: 5, name: 1, city: 2, date: 3 },
  };

  function readTournaments(list) {
    const sections = [];
    for (const table of document.querySelectorAll("table.omnipong")) {
      const headings = [...table.querySelectorAll("th")].map((th) => th.textContent.trim());
      if (isMembers
        ? headings.length !== list.columns || headings[list.city] !== "City, State" || headings[list.date] !== "Date"
        : headings[list.level] !== "USATT Level") continue;
      const heading = table.previousElementSibling;
      const title = heading?.textContent.trim() ?? "";
      const listsState = headings[list.city] === "City, State";
      // National sections mix states, and repeat events that are also listed under their state.
      const national = isMembers ? /^USATT /.test(title) : listsState;
      const rows = [...table.rows].slice(1).filter((row) => row.cells.length === list.columns);
      const events = rows.map((row) => {
        const text = (index) => row.cells[index].textContent.trim();
        const city = text(list.city);
        const code = city.match(/,\s*([A-Za-z]{2})$/)?.[1].toUpperCase();
        const place = national ? STATES[code] ?? city.split(",").pop().trim() : title;
        return {
          row, place, national,
          addPlace: !listsState,
          home: row.parentElement,
          key: [text(list.name), text(list.date), place].join("|"),
          date: startDate(text(list.date)),
          level: list.level ? text(list.level) : "",
          open: !!row.cells[0].querySelector('input[value="Enter"]'),
        };
      });
      // Signed-in sections are wrapped in one element; public ones are loose siblings.
      const gap = table.nextElementSibling?.nodeName === "BR" ? table.nextElementSibling : null;
      const parts = isMembers ? [table.closest("h4") ?? table] : [heading, table, gap].filter(Boolean);
      sections.push({ table, events, parts });
    }
    const local = new Set(sections.flatMap((s) => s.events).filter((e) => !e.national).map((e) => e.key));
    for (const { events } of sections) {
      for (const event of events) event.repeat = event.national && local.has(event.key);
    }
    return sections;
  }

  function addTournamentFilters() {
    const list = isMembers ? LISTS.member : LISTS.public;
    const storageKey = isMembers ? `${FILTER_KEY}Member` : FILTER_KEY;
    const sections = readTournaments(list);
    const rows = sections.flatMap((section) => section.events);
    const events = rows.filter((event) => !event.repeat);
    if (!events.length) return;

    const makeSelect = (allLabel, key, order) => {
      const values = [...new Set(events.map((event) => event[key]))].filter(Boolean).sort(order);
      return el("select", {}, el("option", { value: "", textContent: allLabel }),
        ...values.map((value) => el("option", { value, textContent: value })));
    };
    const stars = (level) => (/^\d/.test(level) ? parseInt(level, 10) : -1);

    const place = makeSelect("Anywhere", "place", (a, b) => a.localeCompare(b));
    const level = makeSelect("Any level", "level",
      (a, b) => stars(b) - stars(a) || a.localeCompare(b));
    const open = el("input", { type: "checkbox" });
    const order = el("select", {},
      el("option", { value: "", textContent: "State" }),
      el("option", { value: "date", textContent: "Date" }));
    const clear = el("button", { type: "button", textContent: "Clear filters" });
    const count = el("span", { className: "omni-count" });
    count.setAttribute("role", "status");
    const bar = el("div", { className: "omni-bar" },
      el("label", {}, "Location", place),
      ...(list.level ? [el("label", {}, "Level", level)] : []),
      el("label", {}, open, "Open for entry"),
      el("label", {}, "Group by", order),
      clear, count);
    const byDate = el("div", { className: "omni-by-date" });
    sections[0].parts[0].before(bar, byDate);

    // Kept for this tab only, so going to a player list and back doesn't lose them.
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey)) ?? {};
      place.value = saved.place ?? "";
      level.value = saved.level ?? "";
      order.value = saved.order ?? "";
      open.checked = !!saved.open;
    } catch {}
    // A saved choice this list doesn't have leaves the select blank.
    for (const select of [place, level, order]) if (select.selectedIndex < 0) select.value = "";

    function restoreRows() {
      for (const event of rows) event.home.append(event.row);
      for (const label of document.querySelectorAll(".omni-place")) label.remove();
      byDate.replaceChildren();
    }

    function showByDate(matches) {
      const months = new Map();
      const sorted = [...matches].sort((a, b) => (a.date ?? Infinity) - (b.date ?? Infinity));
      for (const event of sorted) {
        const month = event.date
          ? event.date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : "Date not listed";
        if (!months.has(month)) months.set(month, []);
        months.get(month).push(event);
      }
      for (const [month, monthEvents] of months) {
        const table = sections[0].table.cloneNode(false);
        table.classList.remove("omni-hidden");
        const header = sections[0].table.rows[0].cloneNode(true);
        header.cells[list.city].textContent = "City, State";
        const body = el("tbody", {}, header, ...monthEvents.map((event) => event.row));
        for (const event of monthEvents) {
          if (event.addPlace) {
            event.row.cells[list.city].append(el("span", {
              className: "omni-place", textContent: `, ${STATE_CODES[event.place] ?? event.place}`,
            }));
          }
        }
        table.append(body);
        byDate.append(el("h4", { textContent: month }), table);
      }
    }

    const inPlace = (event) => !place.value || event.place === place.value;
    const atLevel = (event) => !level.value || event.level === level.value;
    const isOpen = (event) => !open.checked || event.open;

    // Each option's count allows for the other filters, so it says what picking it would show.
    function updateCounts(select, key, others) {
      const possible = events.filter((event) => others.every((test) => test(event)));
      for (const option of [...select.options].slice(1)) {
        const count = possible.filter((event) => event[key] === option.value).length;
        option.textContent = `${option.value} (${count})`;
      }
    }

    function update() {
      restoreRows();
      const matches = new Set(events.filter((e) => inPlace(e) && atLevel(e) && isOpen(e)));
      updateCounts(place, "place", [atLevel, isOpen]);
      updateCounts(level, "level", [inPlace, isOpen]);
      const dated = order.value === "date" && !isOff();
      const filtered = !!(place.value || level.value || open.checked);
      const shown = (event) => matches.has(event) || (event.repeat && !filtered);

      for (const event of rows) event.row.classList.toggle("omni-hidden", !shown(event));
      for (const section of sections) {
        const empty = dated || !section.events.some(shown);
        for (const part of section.parts) part.classList.toggle("omni-hidden", empty);
      }
      if (dated) showByDate(matches);

      count.textContent = !filtered ? `${events.length} tournaments` : matches.size
        ? `Showing ${matches.size} of ${events.length}`
        : "No tournaments match these filters";
      clear.hidden = !filtered;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({
          place: place.value, level: level.value, order: order.value, open: open.checked,
        }));
      } catch {}
    }

    bar.addEventListener("change", update);
    clear.addEventListener("click", () => {
      place.value = level.value = "";
      open.checked = false;
      update();
      place.focus();
    });
    onSwitch.push(update);
    update();
  }

  // ---- Player lists: filter as you type ----

  const words = (text) =>
    text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  function addPlayerSearch() {
    // OmniPong's own box only jumps to the next match on the page.
    const original = document.getElementById("search")?.closest("table");
    if (!original) return;

    const lists = [...document.querySelectorAll("table.omnipong")].map((table) => {
      const gap = table.nextElementSibling?.nodeName === "BR" ? table.nextElementSibling : null;
      // Club and state views have spacer rows between groups.
      const rows = [...table.rows].filter((row) => row.querySelector("td")).map((row) => ({
        row,
        words: row.cells.length >= 4 && row.cells[0].textContent.trim()
          ? [...new Set(words([...row.cells].map((cell) => cell.textContent).join(" ")))]
          : null,
      }));
      return { rows, parts: [table, gap].filter(Boolean) };
    }).filter((list) => list.rows.some((item) => item.words));
    if (!lists.length) return;

    const total = lists.reduce((sum, list) => sum + list.rows.filter((item) => item.words).length, 0);
    const noun = view === "102" ? "entries" : "players";
    const input = el("input", {
      type: "search", placeholder: "Name, club, state or event", autocomplete: "off", spellcheck: false,
    });
    if (view === "102") input.placeholder = "Name, club or state";
    const count = el("span", { className: "omni-count" });
    count.setAttribute("role", "status");
    original.classList.add("omni-replaced");
    original.before(el("div", { className: "omni-bar" }, el("label", {}, "Find players", input), count));

    function update() {
      const wanted = words(input.value);
      let shown = 0;
      for (const list of lists) {
        let any = false;
        for (const { row, words: has } of list.rows) {
          const match = !wanted.length ||
            (!!has && wanted.every((want) => has.some((word) => word.startsWith(want))));
          row.classList.toggle("omni-hidden", !match);
          if (match && has) { any = true; shown++; }
        }
        for (const part of list.parts) part.classList.toggle("omni-hidden", !any);
      }
      if (!wanted.length) count.textContent = `${total.toLocaleString("en-US")} ${noun}`;
      else if (shown) count.textContent = `Showing ${shown.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} ${noun}`;
      else count.textContent = `No ${noun} match “${input.value.trim()}”`;
    }

    input.addEventListener("input", update);
    update();
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (isMembers) {
      if (!memberPage) return;
      addToggle();
      markCardTables();
      addTapSupport();
      addAccountButton();
      if (memberPage === "events") markEntryEvents();
      if (memberPage === "summary") markSummary();
      if (upcomingTournaments) addTournamentFilters();
      return;
    }
    addToggle();
    markCardTables();
    addTapSupport();
    markCurrentView();
    markResults();
    fitDraw();
    addTournamentFilters();
    addPlayerSearch();
  });
})();
