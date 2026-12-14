document.addEventListener("DOMContentLoaded", () => {
  const controls = document.getElementById("controls");
  const content = document.getElementById("game-directory-content");
  if (!controls || !content) return;

  const IS_LOCAL =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost";

  const CSV_URL = IS_LOCAL
    ? "sega crew database - master sheet.csv"
    : "sega crew database - master sheet.csv";

  const RACES_CSV_URL = IS_LOCAL
    ? "SEGA CREW RACES - MASTER.csv"
    : "SEGA CREW RACES - MASTER.csv";

  const FREE_FOR_ALL_CSV_URL = IS_LOCAL
    ? "SEGA CREW FREE FOR ALL - MASTER.csv"
    : "SEGA CREW FREE FOR ALL - MASTER.csv";

  const SEARCH_RESULT_LIMIT = 10;

  const MONTHS_TITLE = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  let allRows = [];
  let raceRows = [];
  let raceData = [];
  let freeForAllRows = [];
  let freeForAllExpandedRows = [];
  let gameIndex = [];
  let consoleCounts = [];
  let selectedConsoleFilter = "";
  let currentSelection = null;
  let currentGameRunRows = [];
  let currentGameRunIndex = -1;
  let searchMatches = [];
  let searchActiveIndex = -1;
  let artRequestId = 0;
  let lastFocusedBeforeModal = null;

  const TRILOGY_MAP = {
    "Golden Axe Trilogy": [
      "Golden Axe",
      "Golden Axe II",
      "Golden Axe III"
    ],
    "Bare Knuckle Trilogy": [
      "Bare Knuckle",
      "Bare Knuckle 2",
      "Bare Knuckle 3"
    ],
    "Shinobi Trilogy Shuffler": [
      "The Revenge of Shinobi",
      "Shadow Dancer: The Secret of Shinobi",
      "Shinobi III: Return of the Ninja Master"
    ],
    "Shinobi Trilogy": [
      "The Revenge of Shinobi",
      "Shadow Dancer: The Secret of Shinobi",
      "Shinobi III: Return of the Ninja Master"
    ],
    "Shinobi Relay": [
      "The Revenge of Shinobi",
      "Shadow Dancer: The Secret of Shinobi",
      "Shinobi III: Return of the Ninja Master"
    ],
    "Shinobi Shuffler": [
      "The Revenge of Shinobi",
      "Shadow Dancer: The Secret of Shinobi",
      "Shinobi III: Return of the Ninja Master"
    ],
    "The Acclaim Shit-Fecta": [
      "Spider-Man",
      "Wolverine: Adamantium Rage",
      "Batman Forever"
    ],
    "Ecco Trilogy": [
      "Ecco the Dolphin",
      "Ecco: The Tides of Time",
      "Ecco Jr."
    ],
    "Alex Kidd in Miracle World Trilogy Shuffler": [
      "Alex Kidd in Miracle World",
      "Alex Kidd 3: Curse in Miracle World",
      "Alex Kidd in Miracle World 2"
    ],
    "Sonic Rush Trilogy": [
      "Sonic Rush",
      "Sonic Rush Adventure",
      "Sonic Colors"
    ],
    "Classic Sonic Trilogy": [
      "Sonic the Hedgehog",
      "Sonic the Hedgehog 2",
      "Sonic & Knuckles"
    ],
    "Valis Trilogy": [
      "Valis: The Fantasm Soldier",
      "Syd of Valis",
      "Valis III"
    ]
  };

  const EXCLUDED_DISPLAY_RUNNERS = new Set([
    "dr_fatbody",
    "eighttt",
    "thiagoch",
    "rodas13",
    "rodas13_"
  ]);

  const RACE_GAME_CONSOLE_OVERRIDES = {
    "Battle Golfer Yui": "Mega Drive",
    "Magical Taruruto-kun": "Mega Drive",
    "Bishoujo Senshi Sailor Moon": "Mega Drive"
  };

  const wrapper = document.createElement("div");
  wrapper.className = "sc-page-controls";

  const searchField = document.createElement("div");
  searchField.className = "sc-field sc-field-search";

  const searchLabel = document.createElement("label");
  searchLabel.className = "sc-label";
  searchLabel.htmlFor = "scGameSearch";
  searchLabel.textContent = "Search games";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.id = "scGameSearch";
  searchInput.className = "sc-search-input";
  searchInput.placeholder = "Loading games...";
  searchInput.autocomplete = "off";
  searchInput.spellcheck = false;
  searchInput.disabled = true;
  searchInput.setAttribute("role", "combobox");
  searchInput.setAttribute("aria-autocomplete", "list");
  searchInput.setAttribute("aria-expanded", "false");
  searchInput.setAttribute("aria-controls", "scGameSearchResults");

  const searchResults = document.createElement("div");
  searchResults.className = "sc-search-results";
  searchResults.id = "scGameSearchResults";
  searchResults.setAttribute("role", "listbox");
  searchResults.setAttribute("aria-label", "Matching games");

  searchField.appendChild(searchLabel);
  searchField.appendChild(searchInput);
  searchField.appendChild(searchResults);

  const dropdownField = document.createElement("div");
  dropdownField.className = "sc-field sc-field-dropdown";

  const gameLabel = document.createElement("div");
  gameLabel.className = "sc-label";
  gameLabel.id = "scGameDropdownLabel";
  gameLabel.textContent = "Or browse all games";

  const dropdown = document.createElement("div");
  dropdown.className = "sc-dropdown";
  dropdown.id = "gameDropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "sc-dropdown-trigger";
  trigger.id = "gameDropdownTrigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-labelledby", "scGameDropdownLabel gameDropdownTrigger");
  trigger.textContent = "Loading games...";

  const menu = document.createElement("div");
  menu.className = "sc-dropdown-menu";
  menu.setAttribute("role", "listbox");

  dropdown.appendChild(trigger);
  dropdown.appendChild(menu);

  dropdownField.appendChild(gameLabel);
  dropdownField.appendChild(dropdown);

  const consoleField = document.createElement("div");
  consoleField.className = "sc-field sc-field-console";

  const consoleLabel = document.createElement("div");
  consoleLabel.className = "sc-label";
  consoleLabel.id = "scConsoleLabel";
  consoleLabel.textContent = "Console";

  const consoleDropdown = document.createElement("div");
  consoleDropdown.className = "sc-dropdown";
  consoleDropdown.id = "consoleDropdown";

  const consoleTrigger = document.createElement("button");
  consoleTrigger.type = "button";
  consoleTrigger.className = "sc-dropdown-trigger";
  consoleTrigger.id = "consoleDropdownTrigger";
  consoleTrigger.setAttribute("aria-haspopup", "listbox");
  consoleTrigger.setAttribute("aria-expanded", "false");
  consoleTrigger.setAttribute("aria-labelledby", "scConsoleLabel consoleDropdownTrigger");
  consoleTrigger.textContent = "All consoles";

  const consoleMenu = document.createElement("div");
  consoleMenu.className = "sc-dropdown-menu sc-console-menu";

  const consoleFilterInput = document.createElement("input");
  consoleFilterInput.type = "search";
  consoleFilterInput.className = "sc-console-filter-input";
  consoleFilterInput.placeholder = "Filter consoles";
  consoleFilterInput.autocomplete = "off";
  consoleFilterInput.spellcheck = false;
  consoleFilterInput.setAttribute("aria-label", "Filter consoles");

  const consoleList = document.createElement("div");
  consoleList.className = "sc-console-list";
  consoleList.setAttribute("role", "listbox");
  consoleList.setAttribute("aria-label", "Consoles");

  consoleMenu.appendChild(consoleFilterInput);
  consoleMenu.appendChild(consoleList);

  consoleDropdown.appendChild(consoleTrigger);
  consoleDropdown.appendChild(consoleMenu);

  consoleField.appendChild(consoleLabel);
  consoleField.appendChild(consoleDropdown);

  wrapper.appendChild(searchField);
  wrapper.appendChild(dropdownField);
  wrapper.appendChild(consoleField);

  controls.appendChild(wrapper);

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

  let gameTypeSearch = "";
  let gameTypeSearchTimer = null;

  function normalizeName(value) {
    return String(value || "").trim();
  }

  function normalizeHandle(value) {
    return String(value || "").trim().toLowerCase();
  }

  function compareText(a, b) {
    return a.localeCompare(b, undefined, { sensitivity: "base" });
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function isTrilogyTitle(gameName) {
    return Object.prototype.hasOwnProperty.call(TRILOGY_MAP, gameName);
  }

  function getMatchingTrilogyTitles(gameName) {
    return Object.entries(TRILOGY_MAP)
      .filter(([, componentGames]) => componentGames.includes(gameName))
      .map(([trilogyTitle]) => trilogyTitle);
  }

  function getRaceGameConsoleOverride(gameName) {
    return RACE_GAME_CONSOLE_OVERRIDES[normalizeName(gameName)] || "";
  }

  function rowHasExcludedDisplayRunner(row) {
    for (let i = 1; i <= 25; i++) {
      const runner = normalizeHandle(row[`RUNNER${i}`]);

      if (EXCLUDED_DISPLAY_RUNNERS.has(runner)) {
        return true;
      }
    }

    return false;
  }

  function formatDate(dateStr) {
    const raw = normalizeName(dateStr);
    const parts = raw.split("/");
    if (parts.length !== 3) return raw;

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
      return raw;
    }

    return `${MONTHS_TITLE[month - 1]} ${day} ${year}`;
  }

  function buildExpandedFreeForAllRows(rows) {
    const currentContext = {
      EVENTID: "",
      RUNID: "",
      DATE: "",
      EVENT: "",
      RACETITLE: "",
      VIDEOURL: ""
    };

    return rows.map(row => {
      const eventId = normalizeName(row.EVENTID);
      const runId = normalizeName(row.RUNID);
      const date = normalizeName(row.DATE);
      const event = normalizeName(row.EVENT);
      const raceTitle = normalizeName(row.RACETITLE);
      const videoUrl = normalizeName(row.VIDEOURL);

      if (eventId) currentContext.EVENTID = eventId;
      if (runId) currentContext.RUNID = runId;
      if (date) currentContext.DATE = date;
      if (event) currentContext.EVENT = event;
      if (raceTitle) currentContext.RACETITLE = raceTitle;
      if (videoUrl) currentContext.VIDEOURL = videoUrl;

      return {
        ...row,
        EVENTID: eventId || currentContext.EVENTID,
        RUNID: runId || currentContext.RUNID,
        DATE: date || currentContext.DATE,
        EVENT: event || currentContext.EVENT,
        RACETITLE: raceTitle || currentContext.RACETITLE,
        VIDEOURL: videoUrl || currentContext.VIDEOURL,
        RUNTYPE: raceTitle || currentContext.RACETITLE || "Free For All",
        SPEEDRUNTYPE: normalizeName(row.SPEEDRUNTYPE),
        _isFreeForAll: true
      };
    });
  }

  function parseRaceFinishTime(timeStr) {
    const raw = normalizeName(timeStr);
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

  function normalizeRaceGameId(gameId) {
    const raw = normalizeName(gameId).toUpperCase();
    if (!raw) return "";
    return raw.replace(/[A-Z]+$/, "");
  }

  function getRaceGameDedupKey(row) {
    const gameId = normalizeName(row.GAMEID);
    const game = normalizeName(row.GAME);

    if (gameId) {
      const normalizedId = normalizeRaceGameId(gameId);
      if (normalizedId) return normalizedId;
    }

    return game;
  }

  function buildRaceDatabase(rows) {
    const races = [];
    let currentRace = null;
    let currentRaceSeenGameKeys = new Set();

    rows.forEach(row => {
      const eventId = normalizeName(row.EVENTID);
      const key = normalizeName(row.KEY);
      const eventName = normalizeName(row.EVENT);
      const game = normalizeName(row.GAME);
      const videoUrl = normalizeName(row.VIDEOURL);
      const date = normalizeName(row.DATE);

      if (eventId && (!currentRace || currentRace.eventId !== eventId)) {
        if (currentRace) {
          races.push(currentRace);
        }

        const runners = [];

        for (let i = 1; i <= 10; i++) {
          const name = normalizeName(row[`RUNNER${i}`]);
          const rawTime = normalizeName(row[`RUNNER${i}TIME`]);

          if (name) {
            const parsedSeconds = parseRaceFinishTime(rawTime);

            runners.push({
              name,
              time: rawTime || "",
              seconds: parsedSeconds,
              isDNF: rawTime !== "" && parsedSeconds === null
            });
          }
        }

        currentRace = {
          eventId,
          key,
          eventName,
          date,
          videoUrl,
          runners,
          games: []
        };

        currentRaceSeenGameKeys = new Set();
      }

      if (currentRace && game) {
        const dedupKey = getRaceGameDedupKey(row);

        if (!currentRaceSeenGameKeys.has(dedupKey)) {
          currentRace.games.push(game);
          currentRaceSeenGameKeys.add(dedupKey);
        }
      }
    });

    if (currentRace) {
      races.push(currentRace);
    }

    return races;
  }

  function getConsoleForRaceEvent(eventName) {
    const cleanEvent = normalizeName(eventName).toLowerCase();

    if (cleanEvent.includes("sega 8")) return "Genesis";
    if (cleanEvent.includes("mega 16")) return "Genesis";
    if (cleanEvent.includes("sega 16")) return "Genesis";
    if (cleanEvent.includes("master 8")) return "Master System";
    if (cleanEvent.includes("5g game gear")) return "Game Gear";
    if (cleanEvent.includes("saturn8lia")) return "Saturn";
    if (cleanEvent.includes("shinobi")) return "Genesis";
    if (cleanEvent.includes("sega world championships")) return "Genesis";

    return "";
  }

  function getKnownConsolesForGame(gameName) {
    const consoles = new Set();

    allRows.forEach(row => {
      const rowGame = normalizeName(row.GAME);
      const rowConsole = normalizeName(row.CONSOLE);

      if (rowGame === gameName && rowConsole) {
        consoles.add(rowConsole);
      }
    });

    return [...consoles].sort(compareText);
  }

  function inferConsoleForRaceGame(gameName, race) {
    const overrideConsole = getRaceGameConsoleOverride(gameName);
    if (overrideConsole) return overrideConsole;

    const eventConsole = getConsoleForRaceEvent(race.eventName);
    if (eventConsole) return eventConsole;

    const knownConsoles = getKnownConsolesForGame(gameName);
    return knownConsoles[0] || "";
  }

  function buildGameIndex() {
    const gameToConsoles = new Map();

    function addGame(game, consoleName) {
      if (!game || isTrilogyTitle(game)) return;

      if (!gameToConsoles.has(game)) {
        gameToConsoles.set(game, new Set());
      }

      if (consoleName) {
        gameToConsoles.get(game).add(consoleName);
      }
    }

    [...allRows, ...freeForAllExpandedRows].forEach(row => {
      addGame(normalizeName(row.GAME), normalizeName(row.CONSOLE));
    });

    raceData.forEach(race => {
      race.games.forEach(game => {
        const cleanGame = normalizeName(game);
        addGame(cleanGame, inferConsoleForRaceGame(cleanGame, race));
      });
    });

    return [...gameToConsoles.entries()]
      .map(([game, consoleSet]) => ({
        game,
        consoles: [...consoleSet].sort(compareText)
      }))
      .sort((a, b) => compareText(a.game, b.game));
  }

  function buildConsoleCounts(index) {
    const counts = new Map();

    index.forEach(entry => {
      entry.consoles.forEach(consoleName => {
        counts.set(consoleName, (counts.get(consoleName) || 0) + 1);
      });
    });

    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (b.count - a.count) || compareText(a.name, b.name));
  }

  function getGameEntry(gameName) {
    return gameIndex.find(entry => entry.game === gameName) || null;
  }

  function getFilteredGames() {
    if (!selectedConsoleFilter) return gameIndex;
    return gameIndex.filter(entry => entry.consoles.includes(selectedConsoleFilter));
  }

  function getDefaultConsoleForGame(entry) {
    if (selectedConsoleFilter) return selectedConsoleFilter;
    if (entry && entry.consoles.length === 1) return entry.consoles[0];
    return "";
  }

  function getRaceDerivedRowsForGame(selectedOption) {
    const matchingTrilogies = getMatchingTrilogyTitles(selectedOption.game);

    const matchingRaces = raceData.filter(race => {
      return race.games.some(game => {
        const cleanGame = normalizeName(game);
        return cleanGame === selectedOption.game || matchingTrilogies.includes(cleanGame);
      });
    });

    return matchingRaces
      .map(race => {
        const inferredConsole = inferConsoleForRaceGame(selectedOption.game, race);

        if (
          selectedOption.console &&
          normalizeName(inferredConsole) !== normalizeName(selectedOption.console)
        ) {
          return null;
        }

        return {
          GAME: selectedOption.game,
          EVENT: race.eventName,
          DATE: race.date,
          RUNTYPE: "Race",
          SPEEDRUNTYPE: "",
          CONSOLE: inferredConsole,
          VIDEOURL: race.videoUrl,
          VIDEOURL2: "",
          TIMESTAMP: "",
          TIMESTAMP2: "",
          _isRaceDerived: true,
          _race: race,
          ...Object.fromEntries(
            race.runners.map((runner, index) => [`RUNNER${index + 1}`, runner.name])
          )
        };
      })
      .filter(Boolean);
  }

  function rowMatchesSelection(row, selectedOption, matchingTrilogies) {
    const rowGame = normalizeName(row.GAME);
    const rowConsole = normalizeName(row.CONSOLE);

    if (rowGame !== selectedOption.game && !matchingTrilogies.includes(rowGame)) {
      return false;
    }

    if (selectedOption.console) {
      return rowConsole === selectedOption.console;
    }

    return true;
  }

  function getFreeForAllRowsForGame(selectedOption) {
    const matchingTrilogies = getMatchingTrilogyTitles(selectedOption.game);

    return freeForAllExpandedRows
      .filter(row => rowMatchesSelection(row, selectedOption, matchingTrilogies))
      .map(row => ({
        ...row,
        RUNTYPE: normalizeName(row.RACETITLE) || "Free For All",
        SPEEDRUNTYPE: normalizeName(row.SPEEDRUNTYPE),
        _isFreeForAll: true
      }));
  }

  function getGameRows(selectedOption) {
    const matchingTrilogies = getMatchingTrilogyTitles(selectedOption.game);

    const normalRows = allRows.filter(row =>
      rowMatchesSelection(row, selectedOption, matchingTrilogies)
    );

    const combinedRows = [
      ...normalRows,
      ...getFreeForAllRowsForGame(selectedOption),
      ...getRaceDerivedRowsForGame(selectedOption)
    ];

    combinedRows.sort((a, b) => {
      return new Date(normalizeName(a.DATE)) - new Date(normalizeName(b.DATE));
    });

    return combinedRows;
  }

  function getNamesFromColumns(row, prefix, maxCount) {
    const names = [];
    for (let i = 1; i <= maxCount; i++) {
      const name = normalizeName(row[`${prefix}${i}`]);
      if (name) names.push(name);
    }
    return names;
  }

  function getRunnerNames(row) {
    return getNamesFromColumns(row, "RUNNER", 25);
  }

  function getRunnerLinksHtml(row) {
    return getRunnerNames(row).map(name => {
      const safeName = encodeURIComponent(name);
      return `<a href="https://twitch.tv/${safeName}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`;
    }).join("<br>");
  }

  function buildTwitchLinksHtml(names) {
    return names.map(name => {
      const safeName = encodeURIComponent(name);
      return `<a href="https://twitch.tv/${safeName}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`;
    }).join(" / ");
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

  function sortRaceEntries(entries) {
    return entries.sort((a, b) => {
      if (a.isDNF && b.isDNF) return 0;
      if (a.isDNF) return 1;
      if (b.isDNF) return -1;
      return a.seconds - b.seconds;
    });
  }

  function buildRaceResultsData(row, timePrefix) {
    const results = [];

    for (let i = 1; i <= 6; i++) {
      const runnerName = normalizeName(row[`RUNNER${i}`]);
      const timeValue = normalizeName(row[`${timePrefix}${i}`]);

      if (!runnerName || !timeValue) continue;

      const seconds = parseRaceTimeToSeconds(timeValue);

      results.push({
        runner: runnerName,
        time: timeValue,
        seconds,
        isDNF: seconds === null
      });
    }

    if (!results.length) return [];

    sortRaceEntries(results);

    const fastestEntry = results.find(r => !r.isDNF);
    const fastest = fastestEntry ? fastestEntry.seconds : null;

    return results.map(item => ({
      runner: item.runner,
      time: item.time,
      difference: item.isDNF || fastest === null ? null : item.seconds - fastest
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
    const game = normalizeName(row.GAME) || "Untitled Run";
    const speedrunType = normalizeName(row.SPEEDRUNTYPE);
    const runType = normalizeName(row.RUNTYPE);
    const typeText = speedrunType || runType || "Run";

    const runnerNames = getRunnerNames(row);
    const runnerLinksHtml = runnerNames.length ? buildTwitchLinksHtml(runnerNames) : "";

    const commentaryNames = getNamesFromColumns(row, "COMMENTARY", 25);
    const commentaryLinksHtml = commentaryNames.length ? buildTwitchLinksHtml(commentaryNames) : "";

    const embedUrl = getYouTubeEmbedUrl(row.VIDEOURL, row.TIMESTAMP);
    const embedUrl2 = getYouTubeEmbedUrl(row.VIDEOURL2, row.TIMESTAMP2);

    let race1Data = [];
    let race2Data = [];

    if (row._isRaceDerived && row._race) {
      const sorted = sortRaceEntries([...row._race.runners]);
      const fastestEntry = sorted.find(r => !r.isDNF);
      const fastest = fastestEntry ? fastestEntry.seconds : null;

      race1Data = sorted.map(item => ({
        runner: item.name,
        time: item.time,
        difference: item.isDNF || fastest === null ? null : item.seconds - fastest
      }));
    } else {
      race1Data = buildRaceResultsData(row, "TIMERUNNER");
      race2Data = buildRaceResultsData(row, "RACE2TIMERUNNER");
    }

    const eventName = normalizeName(row.EVENT);
    const wasOpen = modal.classList.contains("open");

    if (!wasOpen) {
      lastFocusedBeforeModal = document.activeElement;
    }

    modalTitle.textContent = game;

    modalSubtitle.innerHTML = `
      ${eventName ? `<div class="sc-modal-event">${escapeHtml(eventName)}</div>` : ""}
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

    if (race1Data.length || race2Data.length) {
      const raceTablesWrap = document.createElement("div");
      raceTablesWrap.className = "sc-race-tables-wrap";

      const race1Table = createRaceTable("RACE #1", race1Data);
      if (race1Table) raceTablesWrap.appendChild(race1Table);

      const race2Table = createRaceTable("RACE #2", race2Data);
      if (race2Table) raceTablesWrap.appendChild(race2Table);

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

    modal.classList.add("open");
    document.body.style.overflow = "hidden";

    prevBtn.disabled = currentGameRunIndex <= 0;
    nextBtn.disabled = currentGameRunIndex >= currentGameRunRows.length - 1;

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

  prevBtn.addEventListener("click", () => {
    if (currentGameRunIndex > 0) {
      currentGameRunIndex--;
      openRunModal(currentGameRunRows[currentGameRunIndex]);
    }
  });

  nextBtn.addEventListener("click", () => {
    if (currentGameRunIndex < currentGameRunRows.length - 1) {
      currentGameRunIndex++;
      openRunModal(currentGameRunRows[currentGameRunIndex]);
    }
  });

  function closeGameMenu() {
    dropdown.classList.remove("open");
    trigger.setAttribute("aria-expanded", "false");
  }

  function openGameMenu() {
    closeSearchResults();
    closeConsoleMenu();
    dropdown.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => {
      scrollSelectedGameIntoView();
    });
  }

  function scrollSelectedGameIntoView() {
    const selectedValue = normalizeName(trigger.dataset.value);
    if (!selectedValue) return;

    const selectedItem = [...menu.querySelectorAll(".sc-dropdown-item")].find(
      item => normalizeName(item.dataset.value) === selectedValue
    );

    if (selectedItem) {
      selectedItem.scrollIntoView({ block: "center" });
    }
  }

  function scrollDropdownMatchIntoView(query) {
    const cleanQuery = normalizeName(query).toLowerCase();
    if (!cleanQuery) return;

    const match = [...menu.querySelectorAll(".sc-dropdown-item")].find(item => {
      return normalizeName(item.dataset.value || item.textContent).toLowerCase().startsWith(cleanQuery);
    });

    if (match) {
      match.scrollIntoView({ block: "center" });
      match.focus({ preventScroll: true });
    }
  }

  function markSelectedMenuItem() {
    const selectedGame = currentSelection ? currentSelection.game : "";

    menu.querySelectorAll(".sc-dropdown-item").forEach(item => {
      const isSelected = Boolean(selectedGame) && item.dataset.value === selectedGame;
      item.classList.toggle("selected", isSelected);
      item.setAttribute("aria-selected", isSelected ? "true" : "false");
    });
  }

  function populateGameDropdown() {
    const games = getFilteredGames();

    menu.innerHTML = "";
    gameLabel.textContent = selectedConsoleFilter
      ? `Or browse ${selectedConsoleFilter} games`
      : "Or browse all games";

    if (!games.length) {
      trigger.textContent = "No games found";
      trigger.dataset.value = "";
      return;
    }

    trigger.textContent = currentSelection ? currentSelection.game : "Select a game";
    trigger.dataset.value = currentSelection ? currentSelection.game : "";

    const defaultItem = document.createElement("button");
    defaultItem.type = "button";
    defaultItem.className = "sc-dropdown-item";
    defaultItem.textContent = "Select a game";
    defaultItem.dataset.value = "";
    defaultItem.setAttribute("role", "option");
    defaultItem.addEventListener("click", () => setSelected(null));
    menu.appendChild(defaultItem);

    games.forEach(entry => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "sc-dropdown-item";
      item.textContent = entry.game;
      item.title = entry.consoles.length
        ? `${entry.game} (${entry.consoles.join(", ")})`
        : entry.game;
      item.dataset.value = entry.game;
      item.setAttribute("role", "option");
      item.addEventListener("click", () => selectGame(entry.game));
      menu.appendChild(item);
    });

    markSelectedMenuItem();
  }

  function closeConsoleMenu() {
    consoleDropdown.classList.remove("open");
    consoleTrigger.setAttribute("aria-expanded", "false");
  }

  function openConsoleMenu() {
    closeGameMenu();
    closeSearchResults();
    consoleFilterInput.value = "";
    renderConsoleMenu();
    consoleDropdown.classList.add("open");
    consoleTrigger.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => {
      consoleFilterInput.focus();
      const selected = consoleList.querySelector(".sc-dropdown-item.selected");
      if (selected) selected.scrollIntoView({ block: "nearest" });
    });
  }

  function updateConsoleTrigger() {
    if (!selectedConsoleFilter) {
      consoleTrigger.textContent = "All consoles";
      return;
    }

    const match = consoleCounts.find(item => item.name === selectedConsoleFilter);
    consoleTrigger.textContent = match
      ? `${match.name} (${match.count})`
      : selectedConsoleFilter;
  }

  function createConsoleOption(name, label, count) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "sc-dropdown-item sc-console-option";
    item.dataset.value = name;
    item.setAttribute("role", "option");

    const isSelected = name === selectedConsoleFilter;
    item.classList.toggle("selected", isSelected);
    item.setAttribute("aria-selected", isSelected ? "true" : "false");

    item.innerHTML = `<span class="sc-console-option-name">${escapeHtml(label)}</span><span class="sc-console-option-count">${count}</span>`;
    item.addEventListener("click", () => {
      closeConsoleMenu();
      setConsoleFilter(name);
      consoleTrigger.focus();
    });

    return item;
  }

  function renderConsoleMenu() {
    const query = normalizeName(consoleFilterInput.value).toLowerCase();
    consoleList.innerHTML = "";

    if (!query) {
      consoleList.appendChild(createConsoleOption("", "All consoles", gameIndex.length));
    }

    const matches = consoleCounts.filter(item => !query || item.name.toLowerCase().includes(query));

    matches.forEach(item => {
      consoleList.appendChild(createConsoleOption(item.name, item.name, item.count));
    });

    if (query && !matches.length) {
      const empty = document.createElement("p");
      empty.className = "sc-search-empty";
      empty.textContent = "No consoles match.";
      consoleList.appendChild(empty);
    }
  }

  consoleFilterInput.addEventListener("input", renderConsoleMenu);

  consoleFilterInput.addEventListener("keydown", (e) => {
    const options = [...consoleList.querySelectorAll(".sc-console-option")];

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (options.length) options[0].focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (options.length) options[0].click();
    } else if (e.key === "Escape") {
      e.stopPropagation();
      closeConsoleMenu();
      consoleTrigger.focus();
    }
  });

  consoleList.addEventListener("keydown", (e) => {
    const options = [...consoleList.querySelectorAll(".sc-console-option")];
    const index = options.indexOf(document.activeElement);
    if (index === -1) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      options[Math.min(index + 1, options.length - 1)].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (index === 0) {
        consoleFilterInput.focus();
      } else {
        options[index - 1].focus();
      }
    } else if (e.key === "Escape") {
      e.stopPropagation();
      closeConsoleMenu();
      consoleTrigger.focus();
    }
  });

  consoleTrigger.addEventListener("click", (e) => {
    e.stopPropagation();

    if (consoleDropdown.classList.contains("open")) {
      closeConsoleMenu();
    } else {
      openConsoleMenu();
    }
  });

  consoleTrigger.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && !consoleDropdown.classList.contains("open")) {
      e.preventDefault();
      openConsoleMenu();
    }
  });

  function setConsoleFilter(consoleName) {
    selectedConsoleFilter = consoleName;
    updateConsoleTrigger();

    if (currentSelection) {
      const entry = getGameEntry(currentSelection.game);
      const stillVisible = entry && (!consoleName || entry.consoles.includes(consoleName));

      if (stillVisible) {
        currentSelection = { game: entry.game, console: getDefaultConsoleForGame(entry) };
      } else {
        currentSelection = null;
      }
    }

    populateGameDropdown();

    if (normalizeName(searchInput.value) && document.activeElement === searchInput) {
      renderSearchResults();
    }

    renderGame(currentSelection);
  }

  function closeSearchResults() {
    searchResults.classList.remove("open");
    searchResults.innerHTML = "";
    searchInput.setAttribute("aria-expanded", "false");
    searchInput.removeAttribute("aria-activedescendant");
    searchMatches = [];
    searchActiveIndex = -1;
  }

  function findGameMatches(query) {
    const cleanQuery = normalizeName(query).toLowerCase();
    if (!cleanQuery) return [];

    const startsWith = [];
    const wordStarts = [];
    const contains = [];

    getFilteredGames().forEach(entry => {
      const lower = entry.game.toLowerCase();

      if (lower.startsWith(cleanQuery)) {
        startsWith.push(entry);
      } else if (lower.split(/[\s:\-–&.,'!]+/).some(word => word.startsWith(cleanQuery))) {
        wordStarts.push(entry);
      } else if (lower.includes(cleanQuery)) {
        contains.push(entry);
      }
    });

    return [...startsWith, ...wordStarts, ...contains].slice(0, SEARCH_RESULT_LIMIT);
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
    searchMatches = findGameMatches(query);
    searchActiveIndex = -1;
    searchResults.innerHTML = "";
    searchInput.removeAttribute("aria-activedescendant");

    if (!normalizeName(query)) {
      closeSearchResults();
      return;
    }

    closeGameMenu();

    if (!searchMatches.length) {
      const empty = document.createElement("p");
      empty.className = "sc-search-empty";
      empty.textContent = selectedConsoleFilter
        ? `No ${selectedConsoleFilter} games match that search.`
        : "No games match that search.";
      searchResults.appendChild(empty);
    } else {
      searchMatches.forEach((entry, i) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "sc-search-option";
        option.id = `scGameSearchOption${i}`;
        option.tabIndex = -1;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.innerHTML = `${highlightMatch(entry.game, query)}${
          entry.consoles.length
            ? `<span class="sc-search-option-meta">${escapeHtml(entry.consoles.join(" · "))}</span>`
            : ""
        }`;
        option.addEventListener("mousedown", e => e.preventDefault());
        option.addEventListener("click", () => chooseSearchResult(entry.game));
        searchResults.appendChild(option);
      });
    }

    searchResults.classList.add("open");
    searchInput.setAttribute("aria-expanded", "true");
  }

  function chooseSearchResult(gameName) {
    searchInput.value = "";
    closeSearchResults();
    selectGame(gameName);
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
      chooseSearchResult(pick.game);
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

  function makeGamePlaceholder(gameName) {
    const div = document.createElement("div");
    div.className = "sc-game-art-placeholder";
    div.setAttribute("aria-hidden", "true");
    div.textContent = (gameName || "?").charAt(0).toUpperCase();
    return div;
  }

  async function getIGDBBoxArt(gameName, consoleName) {
    try {
      const response = await fetch(
        `/api/igdb-cover?game=${encodeURIComponent(gameName)}&console=${encodeURIComponent(consoleName)}`
      );

      if (!response.ok) return "";

      const data = await response.json();
      return data.cover_url || "";
    } catch {
      return "";
    }
  }

  function buildGameSummary(gameRows) {
    const eventSet = new Set();
    const runnerCounts = new Map();

    gameRows.forEach(row => {
      const eventName = normalizeName(row.EVENT);
      if (eventName) eventSet.add(eventName);

      for (let i = 1; i <= 25; i++) {
        const runner = normalizeName(row[`RUNNER${i}`]);
        if (runner) {
          runnerCounts.set(runner, (runnerCounts.get(runner) || 0) + 1);
        }
      }
    });

    let topCount = 0;
    let topRunners = [];

    for (const [runner, count] of runnerCounts.entries()) {
      if (count > topCount) {
        topCount = count;
        topRunners = [runner];
      } else if (count === topCount) {
        topRunners.push(runner);
      }
    }

    let mostCommonRunnerDisplay = "—";

    if (topRunners.length === 1) {
      mostCommonRunnerDisplay = topRunners[0];
    } else if (topRunners.length === 2) {
      mostCommonRunnerDisplay = `Tie between ${topRunners[0]} and ${topRunners[1]}`;
    } else if (topRunners.length > 2) {
      mostCommonRunnerDisplay = `${topRunners.length}-way tie`;
    }

    return {
      runCount: gameRows.length,
      eventCount: eventSet.size,
      mostCommonRunnerDisplay
    };
  }

  function createStat(label, value, small) {
    const stat = document.createElement("div");
    stat.className = "sc-stat";

    const labelEl = document.createElement("div");
    labelEl.className = "sc-stat-label";
    labelEl.textContent = label;

    const valueEl = document.createElement("div");
    valueEl.className = small ? "sc-stat-value sc-stat-value-small" : "sc-stat-value";
    valueEl.textContent = value;

    stat.appendChild(labelEl);
    stat.appendChild(valueEl);
    return stat;
  }

  function renderGameConsoles(info, entry, selectedOption) {
    if (!entry || !entry.consoles.length) return;

    if (entry.consoles.length === 1) {
      const consoleEl = document.createElement("p");
      consoleEl.className = "sc-game-console";
      consoleEl.innerHTML = `Console: <strong>${escapeHtml(entry.consoles[0])}</strong>`;
      info.appendChild(consoleEl);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "sc-game-consoles";

    const label = document.createElement("div");
    label.className = "sc-game-consoles-label";
    label.id = "scGameConsolesLabel";
    label.textContent = "Show runs on";

    const chips = document.createElement("div");
    chips.className = "sc-console-chips";
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-labelledby", "scGameConsolesLabel");

    ["", ...entry.consoles].forEach(consoleName => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "sc-chip";
      chip.textContent = consoleName || "All consoles";
      chip.setAttribute("aria-pressed", consoleName === selectedOption.console ? "true" : "false");
      chip.addEventListener("click", () => {
        setSelected({ game: entry.game, console: consoleName });
      });
      chips.appendChild(chip);
    });

    wrap.appendChild(label);
    wrap.appendChild(chips);
    info.appendChild(wrap);
  }

  function renderGameRunsTable(selectedOption, gameRows, showConsoleColumn) {
    const displayRows = gameRows.filter(row => !rowHasExcludedDisplayRunner(row));
    currentGameRunRows = displayRows;

    const section = document.createElement("section");

    const title = document.createElement("h3");
    title.className = "sc-game-runs-title";
    title.textContent = `${selectedOption.game} runs`;

    const tableWrap = document.createElement("div");
    tableWrap.className = "sc-table-wrap";

    const table = document.createElement("table");
    table.className = "sc-table";

    const thead = document.createElement("thead");
    thead.innerHTML = `
      <tr>
        <th scope="col">GAME</th>
        <th scope="col">EVENT</th>
        <th scope="col">DATE</th>
        ${showConsoleColumn ? `<th scope="col">CONSOLE</th>` : ""}
        <th scope="col">RUN TYPE</th>
        <th scope="col">CATEGORY</th>
        <th scope="col">RUNNER(S)</th>
      </tr>
    `;

    const tbody = document.createElement("tbody");

    displayRows.forEach((row, index) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td><button type="button" class="sc-game-link"><span class="sc-game-marker" aria-hidden="true">▶</span><span class="sc-game-text">${escapeHtml(normalizeName(row.GAME) || "—")}</span></button></td>
        <td>${escapeHtml(normalizeName(row.EVENT) || "—")}</td>
        <td class="sc-cell-date">${escapeHtml(formatDate(row.DATE) || "—")}</td>
        ${showConsoleColumn ? `<td>${escapeHtml(normalizeName(row.CONSOLE) || "—")}</td>` : ""}
        <td>${escapeHtml(normalizeName(row.RUNTYPE) || "—")}</td>
        <td>${escapeHtml(normalizeName(row.SPEEDRUNTYPE) || "—")}</td>
        <td>${getRunnerLinksHtml(row) || "—"}</td>
      `;

      tr.querySelector(".sc-game-link").addEventListener("click", () => {
        currentGameRunIndex = index;
        openRunModal(row);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(thead);
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    section.appendChild(title);

    if (displayRows.length) {
      section.appendChild(tableWrap);
    } else {
      const msg = document.createElement("p");
      msg.className = "sc-results-message";
      msg.textContent = "No runs to show for this selection.";
      section.appendChild(msg);
    }

    content.appendChild(section);
  }

  function showEmptyState() {
    const count = getFilteredGames().length;
    const msg = document.createElement("p");
    msg.className = "sc-results-message";
    msg.textContent = selectedConsoleFilter
      ? `${count} ${selectedConsoleFilter} ${count === 1 ? "game" : "games"}. Search or pick one to see its runs.`
      : "Search or pick a game to see its runs.";
    content.appendChild(msg);
  }

  async function renderGame(selectedOption) {
    content.innerHTML = "";
    const requestId = ++artRequestId;

    if (!selectedOption) {
      showEmptyState();
      return;
    }

    const entry = getGameEntry(selectedOption.game);
    const gameRows = getGameRows(selectedOption);
    const summary = buildGameSummary(gameRows);
    const showConsoleColumn = Boolean(entry && entry.consoles.length > 1 && !selectedOption.console);

    const card = document.createElement("section");
    card.className = "sc-game-card";

    const artWrap = document.createElement("div");
    artWrap.className = "sc-game-art-wrap";
    artWrap.appendChild(makeGamePlaceholder(selectedOption.game));

    const info = document.createElement("div");
    info.className = "sc-game-info";

    const nameEl = document.createElement("h3");
    nameEl.className = "sc-game-name";
    nameEl.textContent = selectedOption.game;
    info.appendChild(nameEl);

    renderGameConsoles(info, entry, selectedOption);

    const stats = document.createElement("div");
    stats.className = "sc-game-stats";
    stats.appendChild(createStat("Total runs", String(summary.runCount)));
    stats.appendChild(createStat("Events", String(summary.eventCount)));
    stats.appendChild(createStat("Top runner", summary.mostCommonRunnerDisplay, true));
    info.appendChild(stats);

    card.appendChild(artWrap);
    card.appendChild(info);
    content.appendChild(card);

    renderGameRunsTable(selectedOption, gameRows, showConsoleColumn);

    const artConsole = selectedOption.console || normalizeName(gameRows[0]?.CONSOLE);
    const boxArtUrl = await getIGDBBoxArt(selectedOption.game, artConsole);

    if (boxArtUrl && requestId === artRequestId) {
      const img = document.createElement("img");
      img.className = "sc-game-art";
      img.src = boxArtUrl;
      img.alt = `${selectedOption.game} box art`;
      artWrap.innerHTML = "";
      artWrap.appendChild(img);
    }
  }

  function selectGame(gameName) {
    const entry = getGameEntry(gameName);
    if (!entry) return;
    setSelected({ game: entry.game, console: getDefaultConsoleForGame(entry) });
  }

  function setSelected(selectedOption) {
    currentSelection = selectedOption;
    trigger.textContent = selectedOption ? selectedOption.game : "Select a game";
    trigger.dataset.value = selectedOption ? selectedOption.game : "";
    markSelectedMenuItem();
    closeGameMenu();
    renderGame(selectedOption);
  }

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();

    if (dropdown.classList.contains("open")) {
      closeGameMenu();
    } else {
      openGameMenu();
    }
  });

  trigger.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && !dropdown.classList.contains("open")) {
      e.preventDefault();
      openGameMenu();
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
    if (!dropdown.contains(e.target)) closeGameMenu();
    if (!consoleDropdown.contains(e.target)) closeConsoleMenu();
    if (!searchField.contains(e.target)) closeSearchResults();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (modal.classList.contains("open")) {
        closeRunModal();
        return;
      }

      if (dropdown.classList.contains("open")) {
        closeGameMenu();
        trigger.focus();
      }

      if (consoleDropdown.classList.contains("open")) {
        closeConsoleMenu();
        consoleTrigger.focus();
      }
      return;
    }

    if (modal.classList.contains("open")) {
      if (e.key === "ArrowLeft" && !prevBtn.disabled) {
        prevBtn.click();
      } else if (e.key === "ArrowRight" && !nextBtn.disabled) {
        nextBtn.click();
      }
      return;
    }

    if (!dropdown.classList.contains("open")) return;
    if (e.target === searchInput) return;
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;

    gameTypeSearch += e.key.toLowerCase();

    clearTimeout(gameTypeSearchTimer);
    gameTypeSearchTimer = setTimeout(() => {
      gameTypeSearch = "";
    }, 900);

    scrollDropdownMatchIntoView(gameTypeSearch);
  });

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

  Promise.all([
    loadCsv(CSV_URL),
    loadCsv(RACES_CSV_URL),
    loadCsv(FREE_FOR_ALL_CSV_URL)
  ]).then(([mainRows, extraRaceRows, freeForAllData]) => {
    allRows = mainRows;
    raceRows = extraRaceRows;
    freeForAllRows = freeForAllData;
    freeForAllExpandedRows = buildExpandedFreeForAllRows(freeForAllRows);
    raceData = buildRaceDatabase(raceRows);

    gameIndex = buildGameIndex();
    consoleCounts = buildConsoleCounts(gameIndex);

    if (!gameIndex.length) {
      trigger.textContent = "No games found";
      searchInput.placeholder = "No games found";
      content.innerHTML = `<p class="sc-results-message">No games were found in the CSV.</p>`;
      return;
    }

    searchInput.disabled = false;
    searchInput.placeholder = "Type a game name";

    updateConsoleTrigger();
    renderConsoleMenu();
    populateGameDropdown();
    renderGame(null);
  }).catch(err => {
    console.error("CSV load error:", err);
    trigger.textContent = "Failed to load games";
    searchInput.placeholder = "Failed to load games";
    content.innerHTML = `<p class="sc-results-message">Could not load CSV data.</p>`;
  });
});
