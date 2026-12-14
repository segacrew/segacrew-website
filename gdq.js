document.addEventListener("DOMContentLoaded", () => {
  const controls = document.getElementById("controls");
  const content = document.getElementById("gdq-content");
  if (!controls || !content) return;

  const IS_LOCAL =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost";

  const GDQ_CSV_URL = IS_LOCAL
    ? "GDQ - MASTER.csv"
    : "GDQ - MASTER.csv";

  const GDQ_TYPES = [
    { key: "awesome", label: "Awesome Games Done Quick" },
    { key: "summer", label: "Summer Games Done Quick" },
    { key: "other", label: "Other GDQ Events" }
  ];

  let groups = [];
  let selectedIndex = -1;
  let typeAheadText = "";
  let typeAheadTimer = null;

  function normalizeName(value) {
    return String(value || "").trim();
  }

  function normalizeKey(value) {
    return normalizeName(value).toLowerCase();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function withFreshParam(url) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}v=${Date.now()}`;
  }

  function loadCsv(url) {
    return new Promise((resolve, reject) => {
      Papa.parse(withFreshParam(url), {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: results => resolve(results.data || []),
        error: reject
      });
    });
  }

  function getRunnerNames(row) {
    const runners = [];

    for (let i = 1; i <= 4; i++) {
      const runner = normalizeName(row[`RUNNER${i}`]);
      if (runner) runners.push(runner);
    }

    return runners;
  }

  function buildRunnerLinks(runners) {
    if (!runners.length) return "—";

    return runners.map(runner => {
      const safeUrlName = encodeURIComponent(runner);
      return `<a href="https://twitch.tv/${safeUrlName}" target="_blank" rel="noopener noreferrer">${escapeHtml(runner)}</a>`;
    }).join(" / ");
  }

  function buildGameLink(row) {
    const game = normalizeName(row.GAME);
    const videoUrl = normalizeName(row.VIDEOURL);

    if (!game) return "—";

    if (!videoUrl) {
      return `<span class="sc-gdq-game">${escapeHtml(game)}</span>`;
    }

    return `<a class="sc-gdq-game-link" href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer"><span class="sc-gdq-game-marker" aria-hidden="true">▶</span><span class="sc-gdq-game-text">${escapeHtml(game)}</span></a>`;
  }

  function buildGdqEventGroups(rows) {
    const result = [];
    let currentEvent = "";
    let currentGroup = null;

    rows.forEach(row => {
      const eventName = normalizeName(row.EVENT);

      if (eventName) {
        currentEvent = eventName;
        currentGroup = { event: currentEvent, runs: [] };
        result.push(currentGroup);
      }

      if (!currentGroup && currentEvent) {
        currentGroup = { event: currentEvent, runs: [] };
        result.push(currentGroup);
      }

      if (!currentGroup) return;

      const game = normalizeName(row.GAME);
      const category = normalizeName(row.CATEGORY);
      const videoUrl = normalizeName(row.VIDEOURL);
      const runners = getRunnerNames(row);

      if (!game && !category && !videoUrl && !runners.length) return;

      currentGroup.runs.push({
        ...row,
        EVENT: currentEvent
      });
    });

    return result.filter(group => group.event && group.runs.length);
  }

  function getGdqType(eventName) {
    const cleanEvent = normalizeKey(eventName);

    if (cleanEvent.includes("awesome games")) return "awesome";
    if (cleanEvent.includes("summer games")) return "summer";

    return "other";
  }

  function getTypeLabel(typeKey) {
    const match = GDQ_TYPES.find(type => type.key === typeKey);
    return match ? match.label : "";
  }

  const wrapper = document.createElement("div");
  wrapper.className = "sc-page-controls";

  const label = document.createElement("div");
  label.className = "sc-label";
  label.id = "scGdqLabel";
  label.textContent = "Select a GDQ event";

  const dropdown = document.createElement("div");
  dropdown.className = "sc-dropdown";
  dropdown.id = "gdqDropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "sc-dropdown-trigger";
  trigger.id = "gdqDropdownTrigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-labelledby", "scGdqLabel gdqDropdownTrigger");
  trigger.textContent = "Loading events...";
  trigger.disabled = true;

  const menu = document.createElement("div");
  menu.className = "sc-dropdown-menu";
  menu.setAttribute("role", "listbox");

  dropdown.appendChild(trigger);
  dropdown.appendChild(menu);

  wrapper.appendChild(label);
  wrapper.appendChild(dropdown);

  controls.appendChild(wrapper);

  function closeMenu() {
    dropdown.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    dropdown.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => {
      const selected = menu.querySelector(".sc-dropdown-item.selected");
      if (selected) selected.scrollIntoView({ block: "center" });
    });
  }

  function getMenuItems() {
    return [...menu.querySelectorAll(".sc-dropdown-item")];
  }

  function populateMenu() {
    menu.innerHTML = "";

    GDQ_TYPES.forEach(type => {
      const typeGroups = groups
        .map((group, index) => ({ group, index }))
        .filter(item => item.group.type === type.key);

      if (!typeGroups.length) return;

      const heading = document.createElement("div");
      heading.className = "sc-dropdown-group";
      heading.setAttribute("role", "presentation");
      heading.textContent = type.label;
      menu.appendChild(heading);

      typeGroups.forEach(({ group, index }) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "sc-dropdown-item";
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");
        item.dataset.index = String(index);
        item.dataset.value = group.event;
        item.textContent = group.event;
        item.addEventListener("click", () => {
          setSelected(index);
          trigger.focus();
        });
        menu.appendChild(item);
      });
    });
  }

  function markSelected() {
    getMenuItems().forEach(item => {
      const isSelected = Number(item.dataset.index) === selectedIndex;
      item.classList.toggle("selected", isSelected);
      item.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
  }

  function showMessage(text) {
    content.innerHTML = "";
    const msg = document.createElement("p");
    msg.className = "sc-results-message";
    msg.textContent = text;
    content.appendChild(msg);
  }

  function renderEvent(group) {
    content.innerHTML = "";

    const banner = document.createElement("section");
    banner.className = "sc-gdq-banner";

    const info = document.createElement("div");
    info.className = "sc-gdq-banner-info";

    const typeLabel = document.createElement("div");
    typeLabel.className = "sc-gdq-banner-type";
    typeLabel.textContent = getTypeLabel(group.type);

    const title = document.createElement("h3");
    title.className = "sc-gdq-event-title";
    title.textContent = group.event;

    info.appendChild(typeLabel);
    info.appendChild(title);

    const runnerSet = new Set();
    group.runs.forEach(row => getRunnerNames(row).forEach(name => runnerSet.add(normalizeKey(name))));

    const chips = document.createElement("div");
    chips.className = "sc-gdq-chips";

    [
      `${group.runs.length} ${group.runs.length === 1 ? "run" : "runs"}`,
      `${runnerSet.size} ${runnerSet.size === 1 ? "runner" : "runners"}`
    ].forEach(text => {
      const chip = document.createElement("span");
      chip.className = "sc-gdq-chip";
      chip.textContent = text;
      chips.appendChild(chip);
    });

    banner.appendChild(info);
    banner.appendChild(chips);
    content.appendChild(banner);

    const tableWrap = document.createElement("div");
    tableWrap.className = "sc-gdq-table-wrap";

    const table = document.createElement("table");
    table.className = "sc-gdq-table";

    const thead = document.createElement("thead");
    thead.innerHTML = `
      <tr>
        <th scope="col">GAME</th>
        <th scope="col">RUNNER(S)</th>
        <th scope="col">CATEGORY</th>
      </tr>
    `;

    const tbody = document.createElement("tbody");

    group.runs.forEach(row => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${buildGameLink(row)}</td>
        <td>${buildRunnerLinks(getRunnerNames(row))}</td>
        <td>${escapeHtml(normalizeName(row.CATEGORY) || "—")}</td>
      `;

      tbody.appendChild(tr);
    });

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    content.appendChild(tableWrap);
  }

  function setSelected(index) {
    selectedIndex = index;
    closeMenu();
    markSelected();

    const group = groups[index];

    if (!group) {
      trigger.textContent = "Select a GDQ event";
      showMessage("Pick a GDQ event to see the Sega Crew's runs.");
      return;
    }

    trigger.textContent = group.event;
    renderEvent(group);
  }

  trigger.addEventListener("click", e => {
    e.stopPropagation();

    if (dropdown.classList.contains("open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  trigger.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" && !dropdown.classList.contains("open")) {
      e.preventDefault();
      openMenu();
      requestAnimationFrame(() => {
        const target = menu.querySelector(".sc-dropdown-item.selected") || getMenuItems()[0];
        if (target) target.focus();
      });
    }
  });

  menu.addEventListener("keydown", e => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;

    const items = getMenuItems();
    const index = items.indexOf(document.activeElement);
    if (index === -1) return;

    e.preventDefault();
    const nextIndex = e.key === "ArrowDown"
      ? Math.min(index + 1, items.length - 1)
      : Math.max(index - 1, 0);
    items[nextIndex].focus();
  });

  document.addEventListener("click", e => {
    if (!dropdown.contains(e.target)) closeMenu();
  });

  document.addEventListener("keydown", e => {
    if (!dropdown.classList.contains("open")) return;

    if (e.key === "Escape") {
      closeMenu();
      trigger.focus();
      return;
    }

    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;

    typeAheadText += e.key.toLowerCase();
    clearTimeout(typeAheadTimer);
    typeAheadTimer = setTimeout(() => {
      typeAheadText = "";
    }, 900);

    const match = getMenuItems().find(item =>
      normalizeKey(item.dataset.value).includes(typeAheadText)
    );

    if (match) {
      match.scrollIntoView({ block: "center" });
      match.focus({ preventScroll: true });
    }
  });

  showMessage("Loading GDQ data...");

  loadCsv(GDQ_CSV_URL)
    .then(rows => {
      groups = buildGdqEventGroups(rows)
        .reverse()
        .map(group => ({ ...group, type: getGdqType(group.event) }));

      if (!groups.length) {
        trigger.textContent = "No GDQ events found";
        showMessage("No GDQ events were found in the CSV.");
        return;
      }

      trigger.disabled = false;
      populateMenu();
      setSelected(-1);
    })
    .catch(err => {
      console.error("GDQ CSV load error:", err);
      trigger.textContent = "Failed to load events";
      showMessage("Could not load GDQ data.");
    });
});
