document.addEventListener("DOMContentLoaded", () => {
  const controls = document.getElementById("controls");
  if (!controls) return;

  let allRows = [];
  let uniqueEvents = [];
  let currentEventRows = [];
  let currentRunIndex = -1;
  let searchMatches = [];
  let searchActiveIndex = -1;

  const IS_LOCAL =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost";

  const CSV_URL = "sega crew database - master sheet.csv";

  const EXCLUDED_EVENT_KEYS = new Set([]);

  const EXCLUDED_DISPLAY_RUNNERS = new Set([
    "dr_fatbody",
    "eighttt",
    "thiagoch",
    "rodas13",
    "rodas13_"
  ]);

  const SEARCH_RESULT_LIMIT = 10;

  const MONTHS_UPPER = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];

  const MONTHS_TITLE = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const eventImageMap = {
    "1": "images/segathonlogo1.png",
    "2": "images/segaweek.png",
    "3": "images/segamini-logo.png",
    "4": "images/nightmareonsegastreet.png",
    "5": "images/segathon2-new.png",
    "6": "images/segaweenoffset.png",
    "7": "images/shinobithon.png",
    "8": "images/fmv-marathon.png",
    "9": "images/segathon3.png",
    "10": "images/segalympicslogo2.png",
    "11": "images/segasat-logo.png",
    "12": "images/SegaWeen_III_Logo.png",
    "13": "images/ed-a-thon.png",
    "14": "images/segathon4logo.png",
    "15": "images/SegaWeen_Draft_2.png",
    "16": "images/rpg-a-thon.png",
    "17": "images/LICENSEDATHON.png",
    "18": "images/april-fools.png",
    "19": "images/ed-a-thon-2023.png",
    "20": "images/Sega_Crew_Live_Logo_copy.jpg",
    "21": "images/stvlogo.png",
    "22": "images/4040Logo1.png",
    "23": "images/segaween-part-5.png",
    "24": "images/segathonvi.png",
    "25": "images/DreamcastAnniversary.png",
    "26": "images/segalympics_logo_2024.png",
    "27": "images/segathon7.png",
    "28": "images/saturnalia_logo_1.png",
    "29": "images/MKIII.png",
    "30": "images/SW6logo.png",
    "31": "images/segalympics_2026_logo.png",
    "32": "images/Master_System_Mania.png",
    "33": "images/ST8_Logo.png",
    "34": "images/faustathon2_logo.png",
    "35": "images/Master_System_Mania.png",
  };

  const wrapper = document.createElement("div");
  wrapper.className = "sc-page-controls";

  const searchField = document.createElement("div");
  searchField.className = "sc-field sc-field-search";

  const searchLabel = document.createElement("label");
  searchLabel.className = "sc-label";
  searchLabel.htmlFor = "scEventSearch";
  searchLabel.textContent = "Search events";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.id = "scEventSearch";
  searchInput.className = "sc-search-input";
  searchInput.placeholder = "Loading events...";
  searchInput.autocomplete = "off";
  searchInput.spellcheck = false;
  searchInput.disabled = true;
  searchInput.setAttribute("role", "combobox");
  searchInput.setAttribute("aria-autocomplete", "list");
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.setAttribute("aria-controls", "scEventSearchResults");

  const searchResults = document.createElement("div");
  searchResults.className = "sc-search-results";
  searchResults.id = "scEventSearchResults";
  searchResults.setAttribute("role", "listbox");
  searchResults.setAttribute("aria-label", "Matching events");

  searchField.appendChild(searchLabel);
  searchField.appendChild(searchInput);
  searchField.appendChild(searchResults);

  const dropdownField = document.createElement("div");
  dropdownField.className = "sc-field sc-field-dropdown";

  const label = document.createElement("div");
  label.className = "sc-label";
  label.id = "scDropdownLabel";
  label.textContent = "Or pick an event";

  const dropdown = document.createElement("div");
  dropdown.className = "sc-dropdown";
  dropdown.id = "eventDropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "sc-dropdown-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-labelledby", "scDropdownLabel eventDropdownTrigger");
  trigger.id = "eventDropdownTrigger";
  trigger.textContent = "Loading events...";

  const menu = document.createElement("div");
  menu.className = "sc-dropdown-menu";
  menu.setAttribute("role", "listbox");

  let eventTypeSearch = "";
  let eventTypeSearchTimer = null;

  dropdown.appendChild(trigger);
  dropdown.appendChild(menu);

  dropdownField.appendChild(label);
  dropdownField.appendChild(dropdown);

  wrapper.appendChild(searchField);
  wrapper.appendChild(dropdownField);

  const resultsWrap = document.createElement("div");
  resultsWrap.className = "sc-results-wrap";
  resultsWrap.id = "resultsWrap";

  controls.appendChild(wrapper);
  controls.appendChild(resultsWrap);

  const modal = document.createElement("div");
  modal.className = "sc-modal";
  modal.id = "runModal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "scModalTitle");
  modal.innerHTML = `
  <div class="sc-modal-content">
    <button type="button" class="sc-modal-close" aria-label="Close">×</button>

    <div class="sc-modal-nav">
      <button type="button" class="sc-modal-prev">← Previous</button>
      <button type="button" class="sc-modal-next">Next →</button>
    </div>

    <h3 class="sc-modal-title" id="scModalTitle"></h3>
    <div class="sc-modal-subtitle" id="scModalSubtitle"></div>
    <div id="scModalBody"></div>
  </div>
`;

  document.body.appendChild(modal);

  const modalTitle = modal.querySelector("#scModalTitle");
  const modalSubtitle = modal.querySelector("#scModalSubtitle");
  const modalBody = modal.querySelector("#scModalBody");
  const modalClose = modal.querySelector(".sc-modal-close");
  const prevBtn = modal.querySelector(".sc-modal-prev");
  const nextBtn = modal.querySelector(".sc-modal-next");

  let lastFocusedBeforeModal = null;

  prevBtn.addEventListener("click", () => {
    if (currentRunIndex > 0) {
      currentRunIndex--;
      openRunModal(currentEventRows[currentRunIndex]);
    }
  });

  nextBtn.addEventListener("click", () => {
    if (currentRunIndex < currentEventRows.length - 1) {
      currentRunIndex++;
      openRunModal(currentEventRows[currentRunIndex]);
    }
  });

  function closeMenu() {
    dropdown.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
  }

  function openMenu() {
    closeSearchResults();
    dropdown.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => {
      scrollSelectedEventIntoView();
    });
  }

  function scrollSelectedEventIntoView() {
    const selectedName = normalizeName(trigger.dataset.value);
    if (!selectedName) return;

    const selectedItem = [...menu.querySelectorAll(".sc-dropdown-item")].find(
      item => normalizeName(item.dataset.value || item.textContent) === selectedName
    );

    if (selectedItem) {
      selectedItem.scrollIntoView({ block: "center" });
    }
  }

  function scrollEventMatchIntoView(query) {
    const cleanQuery = normalizeName(query).toLowerCase();
    if (!cleanQuery) return;

    const match = [...menu.querySelectorAll(".sc-dropdown-item")].find(item => {
      const value = normalizeName(item.dataset.value || item.textContent).toLowerCase();
      return value.startsWith(cleanQuery);
    });

    if (match) {
      match.scrollIntoView({ block: "center" });
      match.focus({ preventScroll: true });
    }
  }

  function markSelectedMenuItem(eventName) {
    menu.querySelectorAll(".sc-dropdown-item").forEach(item => {
      const isSelected = eventName && item.dataset.value === eventName;
      item.classList.toggle("selected", Boolean(isSelected));
      item.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
  }

  function closeSearchResults() {
    searchResults.classList.remove("open");
    searchResults.innerHTML = "";
    searchInput.setAttribute("aria-expanded", "false");
    searchInput.removeAttribute("aria-activedescendant");
    searchMatches = [];
    searchActiveIndex = -1;
  }

  function findEventMatches(query) {
    const cleanQuery = normalizeName(query).toLowerCase();
    if (!cleanQuery) return [];

    const startsWith = [];
    const contains = [];

    uniqueEvents.forEach(eventName => {
      const lower = eventName.toLowerCase();
      if (lower.startsWith(cleanQuery)) {
        startsWith.push(eventName);
      } else if (lower.includes(cleanQuery)) {
        contains.push(eventName);
      }
    });

    return [...startsWith, ...contains].slice(0, SEARCH_RESULT_LIMIT);
  }

  function highlightMatch(text, query) {
    const cleanQuery = normalizeName(query);
    const index = text.toLowerCase().indexOf(cleanQuery.toLowerCase());

    if (!cleanQuery || index === -1) return escapeHtml(text);

    const before = text.slice(0, index);
    const match = text.slice(index, index + cleanQuery.length);
    const after = text.slice(index + cleanQuery.length);

    return `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${escapeHtml(after)}`;
  }

  function setSearchActive(index) {
    const options = [...searchResults.querySelectorAll(".sc-search-option")];
    if (!options.length) return;

    searchActiveIndex = Math.max(0, Math.min(index, options.length - 1));

    options.forEach((option, i) => {
      const isActive = i === searchActiveIndex;
      option.classList.toggle("active", isActive);
      option.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    const activeOption = options[searchActiveIndex];
    searchInput.setAttribute("aria-activedescendant", activeOption.id);
    activeOption.scrollIntoView({ block: "nearest" });
  }

  function renderSearchResults() {
    const query = searchInput.value;
    searchMatches = findEventMatches(query);
    searchActiveIndex = -1;
    searchResults.innerHTML = "";
    searchInput.removeAttribute("aria-activedescendant");

    if (!normalizeName(query)) {
      closeSearchResults();
      return;
    }

    closeMenu();

    if (!searchMatches.length) {
      const empty = document.createElement("p");
      empty.className = "sc-search-empty";
      empty.textContent = "No events match that search.";
      searchResults.appendChild(empty);
    } else {
      searchMatches.forEach((eventName, i) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "sc-search-option";
        option.id = `scSearchOption${i}`;
        option.tabIndex = -1;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.innerHTML = highlightMatch(eventName, query);
        option.addEventListener("mousedown", e => e.preventDefault());
        option.addEventListener("click", () => chooseSearchResult(eventName));
        searchResults.appendChild(option);
      });
    }

    searchResults.classList.add("open");
    searchInput.setAttribute("aria-expanded", "true");
  }

  function chooseSearchResult(eventName) {
    searchInput.value = "";
    closeSearchResults();
    setSelected(eventName);
  }

  searchInput.addEventListener("input", renderSearchResults);

  searchInput.addEventListener("focus", () => {
    if (normalizeName(searchInput.value)) renderSearchResults();
  });

  searchInput.addEventListener("keydown", (e) => {
    const isOpen = searchResults.classList.contains("open");

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) renderSearchResults();
      if (searchMatches.length) setSearchActive(searchActiveIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (searchMatches.length) setSearchActive(searchActiveIndex <= 0 ? 0 : searchActiveIndex - 1);
    } else if (e.key === "Enter") {
      if (!searchMatches.length) return;
      e.preventDefault();
      const pick = searchActiveIndex >= 0 ? searchMatches[searchActiveIndex] : searchMatches[0];
      chooseSearchResult(pick);
    } else if (e.key === "Escape") {
      if (isOpen) {
        e.stopPropagation();
        closeSearchResults();
      } else if (searchInput.value) {
        searchInput.value = "";
      }
    }
  });

  searchInput.addEventListener("blur", () => {
    setTimeout(() => {
      if (!searchField.contains(document.activeElement)) {
        closeSearchResults();
      }
    }, 0);
  });

  function clearResults(message = "") {
    resultsWrap.innerHTML = "";
    if (message) {
      const msg = document.createElement("p");
      msg.className = "sc-results-message";
      msg.textContent = message;
      resultsWrap.appendChild(msg);
    }
  }

  function parseDateParts(dateStr) {
    const raw = String(dateStr || "").trim();
    const parts = raw.split("/");
    if (parts.length !== 3) return null;

    const month = parseInt(parts[0], 10);
    const day = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);

    if (
      Number.isNaN(month) ||
      Number.isNaN(day) ||
      Number.isNaN(year) ||
      month < 1 ||
      month > 12
    ) {
      return null;
    }

    return { month, day, year, sortKey: (year * 10000) + (month * 100) + day };
  }

  function formatDateToText(dateStr) {
    const raw = String(dateStr || "").trim();
    if (!raw) return "";

    const parts = parseDateParts(raw);
    if (!parts) return raw.toUpperCase();

    return `${MONTHS_UPPER[parts.month - 1]} ${parts.day} ${parts.year}`;
  }

  function formatDateRange(rows) {
    const dates = rows
      .map(row => parseDateParts(row.DATE))
      .filter(Boolean)
      .sort((a, b) => a.sortKey - b.sortKey);

    if (!dates.length) return "";

    const first = dates[0];
    const last = dates[dates.length - 1];
    const firstMonth = MONTHS_TITLE[first.month - 1];
    const lastMonth = MONTHS_TITLE[last.month - 1];

    if (first.sortKey === last.sortKey) {
      return `${firstMonth} ${first.day} ${first.year}`;
    }

    if (first.year === last.year && first.month === last.month) {
      return `${firstMonth} ${first.day} – ${last.day} ${first.year}`;
    }

    if (first.year === last.year) {
      return `${firstMonth} ${first.day} – ${lastMonth} ${last.day} ${first.year}`;
    }

    return `${firstMonth} ${first.day} ${first.year} – ${lastMonth} ${last.day} ${last.year}`;
  }

  function countDistinctDates(rows) {
    return new Set(
      rows.map(row => String(row.DATE || "").trim()).filter(Boolean)
    ).size;
  }

  function getNamesFromColumns(row, prefix, maxCount) {
    const names = [];
    for (let i = 1; i <= maxCount; i++) {
      const name = String(row[`${prefix}${i}`] || "").trim();
      if (name) names.push(name);
    }
    return names;
  }

  function getRunnerNames(row) {
    return getNamesFromColumns(row, "RUNNER", 10);
  }

  function buildTwitchLinksHtml(names) {
    return names.map(name => {
      const safeName = encodeURIComponent(name);
      return `<a href="https://twitch.tv/${safeName}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`;
    }).join(" / ");
  }

  function getRunnerLinksHtml(row) {
    const names = getRunnerNames(row);
    return names.map(name => {
      const safeName = encodeURIComponent(name);
      return `<a href="https://twitch.tv/${safeName}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`;
    }).join("<br>");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function normalizeName(value) {
    return String(value || "").trim();
  }

  function isExcludedEventRow(row) {
    return EXCLUDED_EVENT_KEYS.has(normalizeName(row.KEY));
  }

  function normalizeHandle(value) {
    return String(value || "").trim().toLowerCase();
  }

  function rowHasExcludedDisplayRunner(row) {
    for (let i = 1; i <= 10; i++) {
      const runner = normalizeHandle(row[`RUNNER${i}`]);

      if (EXCLUDED_DISPLAY_RUNNERS.has(runner)) {
        return true;
      }
    }

    return false;
  }

  function parseTimestampToSeconds(timestamp) {
    const raw = String(timestamp || "").trim();
    if (!raw) return 0;

    const parts = raw.split(":").map(part => parseInt(part, 10));

    if (parts.some(Number.isNaN)) return 0;

    if (parts.length === 3) {
      const [hours, minutes, seconds] = parts;
      return (hours * 3600) + (minutes * 60) + seconds;
    }

    if (parts.length === 2) {
      const [minutes, seconds] = parts;
      return (minutes * 60) + seconds;
    }

    if (parts.length === 1) {
      return parts[0];
    }

    return 0;
  }

  function getYouTubeEmbedUrl(url, timestamp) {
    const raw = String(url || "").trim();
    if (!raw) return "";

    try {
      const parsed = new URL(raw);
      let videoId = "";

      if (parsed.hostname.includes("youtu.be")) {
        videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
      } else if (parsed.hostname.includes("youtube.com")) {
        if (parsed.pathname === "/watch") {
          videoId = parsed.searchParams.get("v") || "";
        } else if (parsed.pathname.startsWith("/embed/")) {
          videoId = parsed.pathname.split("/embed/")[1]?.split("/")[0] || "";
        } else if (parsed.pathname.startsWith("/shorts/")) {
          videoId = parsed.pathname.split("/shorts/")[1]?.split("/")[0] || "";
        } else if (parsed.pathname.startsWith("/live/")) {
          videoId = parsed.pathname.split("/live/")[1]?.split("/")[0] || "";
        }
      }

      videoId = videoId.split("?")[0].split("&")[0].trim();
      if (!videoId) return "";

      const startSeconds = parseTimestampToSeconds(timestamp);
      const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);

      if (startSeconds > 0) {
        embedUrl.searchParams.set("start", String(startSeconds));
      }

      return embedUrl.toString();
    } catch {
      return "";
    }
  }

  function parseRaceTimeToSeconds(timeStr) {
    const raw = String(timeStr || "").trim();
    if (!raw) return null;

    const parts = raw.split(":").map(part => parseInt(part, 10));
    if (parts.some(Number.isNaN)) return null;

    if (parts.length === 3) {
      const [hours, minutes, seconds] = parts;
      return (hours * 3600) + (minutes * 60) + seconds;
    }

    if (parts.length === 2) {
      const [minutes, seconds] = parts;
      return (minutes * 60) + seconds;
    }

    if (parts.length === 1) {
      return parts[0];
    }

    return null;
  }

  function formatSecondsAsTime(totalSeconds) {
    const seconds = Math.max(0, Math.floor(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    return `${minutes}:${String(secs).padStart(2, "0")}`;
  }

  function formatDifferenceFromLeader(diffSeconds) {
    if (diffSeconds === null || diffSeconds <= 0) return "—";
    return `+${formatSecondsAsTime(diffSeconds)}`;
  }

  function buildRaceResultsData(row, timePrefix) {
    const results = [];

    for (let i = 1; i <= 10; i++) {
      const runnerName = String(row[`RUNNER${i}`] || "").trim();
      const timeValue = String(row[`${timePrefix}${i}`] || "").trim();

      if (!runnerName || !timeValue) continue;

      const seconds = parseRaceTimeToSeconds(timeValue);

      results.push({
        runner: runnerName,
        time: timeValue,
        seconds: seconds,
        isDNF: seconds === null
      });
    }

    if (!results.length) return [];

    results.sort((a, b) => {
      if (a.isDNF && b.isDNF) return 0;
      if (a.isDNF) return 1;
      if (b.isDNF) return -1;
      return a.seconds - b.seconds;
    });

    const fastestEntry = results.find(r => !r.isDNF);
    const fastest = fastestEntry ? fastestEntry.seconds : null;

    return results.map(item => ({
      runner: item.runner,
      time: item.time,
      difference:
        item.isDNF || fastest === null
          ? null
          : item.seconds - fastest
    }));
  }

  function createRaceTable(title, data) {
    if (!data.length) return null;

    const wrap = document.createElement("div");
    wrap.className = "sc-race-box";

    const heading = document.createElement("div");
    heading.className = "sc-race-title";
    heading.textContent = title;

    const table = document.createElement("table");
    table.className = "sc-race-table";

    table.innerHTML = `
      <thead>
        <tr>
          <th>RUNNER</th>
          <th>TIME</th>
          <th>DIFFERENCE</th>
        </tr>
      </thead>
      <tbody>
        ${data.map(item => `
          <tr>
            <td>${escapeHtml(item.runner)}</td>
            <td>${escapeHtml(item.time)}</td>
            <td>${escapeHtml(formatDifferenceFromLeader(item.difference))}</td>
          </tr>
        `).join("")}
      </tbody>
    `;

    wrap.appendChild(heading);
    wrap.appendChild(table);

    return wrap;
  }

  function getEventHoraroUrl(rows) {
    const firstRow = rows.find(row => normalizeName(row.HORARO));
    return firstRow ? normalizeName(firstRow.HORARO) : "";
  }

  function createVideoEmbed(url, titleText) {
    const iframe = document.createElement("iframe");
    iframe.className = "sc-modal-video";
    iframe.src = url;
    iframe.title = titleText;
    iframe.setAttribute("frameborder", "0");
    iframe.setAttribute(
      "allow",
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    );
    iframe.setAttribute("allowfullscreen", "");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    return iframe;
  }

  function openRunModal(row) {
    const game = String(row.GAME || "").trim() || "Untitled Run";
    const speedrunType = String(row.SPEEDRUNTYPE || "").trim();
    const runType = String(row.RUNTYPE || "").trim();
    const typeText = speedrunType || runType || "Run";

    const runnerNames = getRunnerNames(row);
    const runnerLinksHtml = runnerNames.length
      ? buildTwitchLinksHtml(runnerNames)
      : "";

    const commentaryNames = getNamesFromColumns(row, "COMMENTARY", 4);
    const commentaryLinksHtml = commentaryNames.length
      ? buildTwitchLinksHtml(commentaryNames)
      : "";

    const embedUrl = getYouTubeEmbedUrl(row.VIDEOURL, row.TIMESTAMP);
    const embedUrl2 = getYouTubeEmbedUrl(row.VIDEOURL2, row.TIMESTAMP2);

    const race1Data = buildRaceResultsData(row, "TIMERUNNER");
    const race2Data = buildRaceResultsData(row, "RACE2TIMERUNNER");

    const eventName = String(row.EVENT || "").trim();

    if (!modal.classList.contains("open")) {
      lastFocusedBeforeModal = document.activeElement;
    }

    modalTitle.textContent = game;

    modalSubtitle.innerHTML = `
      ${eventName ? `
        <div class="sc-modal-event">
          ${escapeHtml(eventName)}
        </div>
      ` : ""}

      <div class="sc-modal-meta-line">
        <span class="sc-modal-type">${escapeHtml(typeText)}</span>
        ${runnerLinksHtml ? `<span> by ${runnerLinksHtml}</span>` : ""}
      </div>

      ${commentaryLinksHtml ? `
        <div class="sc-modal-meta-line sc-modal-commentary">
          Commentary by: ${commentaryLinksHtml}
        </div>
      ` : ""}
    `;

    modalBody.innerHTML = "";

    const hasRace1 = race1Data.length > 0;
    const hasRace2 = race2Data.length > 0;

    if (hasRace1 || hasRace2) {
      const raceTablesWrap = document.createElement("div");
      raceTablesWrap.className = "sc-race-tables-wrap";

      if (hasRace1) {
        const race1Table = createRaceTable("RACE #1", race1Data);
        if (race1Table) raceTablesWrap.appendChild(race1Table);
      }

      if (hasRace2) {
        const race2Table = createRaceTable("RACE #2", race2Data);
        if (race2Table) raceTablesWrap.appendChild(race2Table);
      }

      modalBody.appendChild(raceTablesWrap);
    }

    if (embedUrl) {
      modalBody.appendChild(createVideoEmbed(embedUrl, game));
    }

    if (embedUrl2) {
      modalBody.appendChild(createVideoEmbed(embedUrl2, `${game} - Video 2`));
    }

    if (!embedUrl && !embedUrl2) {
      const msg = document.createElement("p");
      msg.className = "sc-modal-message";
      msg.textContent = "No valid YouTube video is available for this run.";
      modalBody.appendChild(msg);
    }

    const wasOpen = modal.classList.contains("open");
    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    prevBtn.disabled = currentRunIndex <= 0;
    nextBtn.disabled = currentRunIndex >= currentEventRows.length - 1;

    modal.querySelector(".sc-modal-content").scrollTop = 0;

    if (!wasOpen) {
      modalClose.focus();
    }
  }

  function closeRunModal() {
    if (!modal.classList.contains("open")) return;

    modal.classList.remove("open");
    modalBody.innerHTML = "";
    document.body.style.overflow = "";

    if (lastFocusedBeforeModal && document.contains(lastFocusedBeforeModal)) {
      lastFocusedBeforeModal.focus();
    }
  }

  modalClose.addEventListener("click", closeRunModal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeRunModal();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal.classList.contains("open")) {
        closeRunModal();
        return;
      }

      if (dropdown.classList.contains("open")) {
        closeMenu();
        trigger.focus();
      }
    }

    if (!modal.classList.contains("open")) return;

    if (e.key === "ArrowLeft" && !prevBtn.disabled) {
      prevBtn.click();
    } else if (e.key === "ArrowRight" && !nextBtn.disabled) {
      nextBtn.click();
    }
  });

  function renderEventBanner(eventId, eventName, rows, horaroUrl) {
    const banner = document.createElement("section");
    banner.className = "sc-event-banner";
    banner.id = "scEventBanner";

    const imageSrc = eventImageMap[eventId];

    if (imageSrc) {
      const imageWrap = document.createElement("div");
      imageWrap.className = "sc-event-image-wrap";
      imageWrap.id = "scEventImageWrap";

      const img = document.createElement("img");
      img.className = "sc-event-image";
      img.src = imageSrc;
      img.alt = `${eventName} logo`;

      imageWrap.appendChild(img);
      banner.appendChild(imageWrap);
    }

    const info = document.createElement("div");
    info.className = "sc-event-info";

    const title = document.createElement("h3");
    title.className = "sc-results-title";
    title.textContent = eventName;
    info.appendChild(title);

    const chipTexts = [];
    const dateRange = formatDateRange(rows);
    const runCount = rows.length;
    const dayCount = countDistinctDates(rows);

    if (dateRange) chipTexts.push(dateRange);
    chipTexts.push(`${runCount} ${runCount === 1 ? "run" : "runs"}`);
    if (dayCount > 1) chipTexts.push(`${dayCount} days`);

    const chips = document.createElement("div");
    chips.className = "sc-event-chips";

    chipTexts.forEach(text => {
      const chip = document.createElement("span");
      chip.className = "sc-event-chip";
      chip.textContent = text;
      chips.appendChild(chip);
    });

    info.appendChild(chips);
    banner.appendChild(info);

    if (horaroUrl) {
      const link = document.createElement("a");
      link.className = "sc-event-horaro";
      link.id = "scEventHoraro";
      link.href = horaroUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Official Schedule ↗";
      banner.appendChild(link);
    }

    resultsWrap.appendChild(banner);
  }

  function buildResultsTable(rowsForEventId) {
    if (!rowsForEventId.length) {
      clearResults("No rows found for this event.");
      return;
    }

    const tableWrap = document.createElement("div");
    tableWrap.className = "sc-table-wrap";

    const table = document.createElement("table");
    table.className = "sc-table";

    const thead = document.createElement("thead");
    thead.innerHTML = `
      <tr>
        <th scope="col">GAME</th>
        <th scope="col">RUN TYPE</th>
        <th scope="col">CATEGORY</th>
        <th scope="col">CONSOLE</th>
        <th scope="col">RUNNER(S)</th>
      </tr>
    `;

    const tbody = document.createElement("tbody");
    const showDayNumbers = countDistinctDates(rowsForEventId) > 1;
    let lastDate = null;
    let dayNumber = 0;

    rowsForEventId.forEach(row => {
      const currentDate = String(row.DATE || "").trim();

      if (currentDate !== lastDate) {
        dayNumber++;
        const dateText = formatDateToText(currentDate);
        const dateLabel = showDayNumbers
          ? `DAY ${dayNumber}${dateText ? ` · ${dateText}` : ""}`
          : dateText;

        const dateRow = document.createElement("tr");
        dateRow.className = "sc-date-row";
        dateRow.innerHTML = `<td colspan="5">${escapeHtml(dateLabel)}</td>`;
        tbody.appendChild(dateRow);
        lastDate = currentDate;
      }

      const gameButtonHtml = `
        <button type="button" class="sc-game-link"><span class="sc-game-marker" aria-hidden="true">▶</span><span class="sc-game-text">${escapeHtml(row.GAME ?? "")}</span></button>
      `;

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${gameButtonHtml}</td>
        <td>${escapeHtml(row.RUNTYPE ?? "")}</td>
        <td>${escapeHtml(row.SPEEDRUNTYPE ?? "")}</td>
        <td>${escapeHtml(row.CONSOLE ?? "")}</td>
        <td>${getRunnerLinksHtml(row)}</td>
      `;

      const gameButton = tr.querySelector(".sc-game-link");
      if (gameButton) {
        gameButton.addEventListener("click", () => {
          currentRunIndex = rowsForEventId.indexOf(row);
          openRunModal(row);
        });
      }

      tbody.appendChild(tr);
    });

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);

    resultsWrap.appendChild(tableWrap);
  }

  function setSelected(eventName) {
    trigger.textContent = eventName || "Select an event";
    trigger.dataset.value = eventName || "";
    markSelectedMenuItem(eventName);
    closeMenu();

    if (!eventName) {
      clearResults("Search or pick an event to see its runs.");
      return;
    }

    const matchingEventRow = allRows.find(
      row => String(row.EVENT || "").trim() === eventName
    );

    if (!matchingEventRow) {
      clearResults("Could not find the selected event.");
      return;
    }

    const eventId = String(matchingEventRow.EVENTID || "").trim();

    if (!eventId) {
      clearResults("Selected event does not have an EVENTID.");
      return;
    }

    const rowsForEventId = allRows
      .filter(row => String(row.EVENTID || "").trim() === eventId)
      .filter(row => !rowHasExcludedDisplayRunner(row));

    const horaroUrl = getEventHoraroUrl(rowsForEventId);

    currentEventRows = rowsForEventId;

    resultsWrap.innerHTML = "";
    renderEventBanner(eventId, eventName, rowsForEventId, horaroUrl);
    buildResultsTable(rowsForEventId);
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    if (dropdown.classList.contains("open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  trigger.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && !dropdown.classList.contains("open")) {
      e.preventDefault();
      openMenu();
    }
  });

  menu.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;

    const items = [...menu.querySelectorAll(".sc-dropdown-item")];
    const index = items.indexOf(document.activeElement);
    if (index === -1) return;

    e.preventDefault();
    const nextIndex = e.key === "ArrowDown"
      ? Math.min(index + 1, items.length - 1)
      : Math.max(index - 1, 0);
    items[nextIndex].focus();
  });

  document.addEventListener("click", (e) => {
    if (!dropdown.contains(e.target)) {
      closeMenu();
    }

    if (!searchField.contains(e.target)) {
      closeSearchResults();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!dropdown.classList.contains("open")) return;
    if (e.target === searchInput) return;
    if (e.key === "Escape") return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;

    eventTypeSearch += e.key.toLowerCase();

    clearTimeout(eventTypeSearchTimer);
    eventTypeSearchTimer = setTimeout(() => {
      eventTypeSearch = "";
    }, 900);

    scrollEventMatchIntoView(eventTypeSearch);
  });

  function withFreshParam(url) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}v=${Date.now()}`;
  }

  Papa.parse(withFreshParam(CSV_URL), {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: function(results) {
      allRows = (results.data || []).filter(row => !isExcludedEventRow(row));

      uniqueEvents = [...new Set(
        allRows
          .map(row => String(row.EVENT || "").trim())
          .filter(v => v !== "")
      )].sort((a, b) => a.localeCompare(b));

      menu.innerHTML = "";
      trigger.textContent = "Select an event";

      if (!uniqueEvents.length) {
        trigger.textContent = "No events found";
        searchInput.placeholder = "No events found";
        return;
      }

      searchInput.disabled = false;
      searchInput.placeholder = "Type an event name";

      const defaultItem = document.createElement("button");
      defaultItem.type = "button";
      defaultItem.className = "sc-dropdown-item";
      defaultItem.textContent = "Select an event";
      defaultItem.dataset.value = "Select an event";
      defaultItem.setAttribute("role", "option");
      defaultItem.addEventListener("click", () => setSelected(""));
      menu.appendChild(defaultItem);

      uniqueEvents.forEach(eventName => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "sc-dropdown-item";
        item.textContent = eventName;
        item.title = eventName;
        item.dataset.value = eventName;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", "false");
        item.addEventListener("click", () => setSelected(eventName));
        menu.appendChild(item);
      });

      clearResults("Search or pick an event to see its runs.");
    },
    error: function(err) {
      console.error("Papa Parse load error:", err);
      trigger.textContent = "Failed to load events";
      searchInput.placeholder = "Failed to load events";
      clearResults("Could not load CSV data.");
    }
  });
});
