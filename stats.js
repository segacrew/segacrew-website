document.addEventListener("DOMContentLoaded", () => {
  const controls = document.getElementById("controls");
  if (!controls) return;

  let activeStatsType = "member";
  
  let racesRows = [];
  let freeForAllRows = [];
  let databaseRows = [];
  let raceData = [];
  let currentStatsCharts = [];
  let videoDurationMap = new Map();
  let activeConsoleStatsType = "Master System";
  let gameLibraryRows = [];
  let twitchChannelStats = null;
  let playtimeStatsReady = false;
  let twitchStatsReady = false;
  
  let statsCache = {
  uniqueGamesRanking: [],
  eventsRanking: [],
  timeActiveRanking: [],
  totalRunsRanking: [],
  mostRacesRanking: [],
  raceWinsRanking: [],
  playtimeRanking: [],
  activeMembersByYear: []
};

  const wrapper = document.createElement("div");
  wrapper.className = "sc-page-controls sc-stats-controls";

  const buttonGroup = document.createElement("div");
  buttonGroup.className = "sc-stats-button-group";

  const memberButton = createStatsButton("Member Stats", "member");
  const gameButton = createStatsButton("Game Stats", "game");
  const crewButton = createStatsButton("Sega Crew Stats", "crew");

  const resultsWrap = document.createElement("div");
  resultsWrap.className = "sc-results-wrap";
  resultsWrap.id = "resultsWrap";

  buttonGroup.appendChild(memberButton);
  buttonGroup.appendChild(gameButton);
  buttonGroup.appendChild(crewButton);

  wrapper.appendChild(buttonGroup);

  controls.appendChild(wrapper);
  controls.appendChild(resultsWrap);

  document.addEventListener("click", (e) => {
    resultsWrap.querySelectorAll(".sc-console-dropdown.open").forEach(openDropdown => {
      if (openDropdown.contains(e.target)) return;

      openDropdown.classList.remove("open");

      const openTrigger = openDropdown.querySelector(".sc-dropdown-trigger");
      if (openTrigger) openTrigger.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;

    resultsWrap.querySelectorAll(".sc-console-dropdown.open").forEach(openDropdown => {
      openDropdown.classList.remove("open");

      const openTrigger = openDropdown.querySelector(".sc-dropdown-trigger");
      if (openTrigger) openTrigger.setAttribute("aria-expanded", "false");
    });
  });
  
  const IS_LOCAL =
  window.location.hostname === "127.0.0.1" ||
  window.location.hostname === "localhost";

const CSV_URLS = {
  races: IS_LOCAL
    ? "SEGA CREW RACES - MASTER.csv"
    : "SEGA CREW RACES - MASTER.csv",

  freeForAll: IS_LOCAL
    ? "SEGA CREW FREE FOR ALL - MASTER.csv"
    : "SEGA CREW FREE FOR ALL - MASTER.csv",

  database: IS_LOCAL
    ? "Sega Crew Database - Master Sheet.csv"
    : "Sega Crew Database - Master Sheet.csv",

  gameLibrary: IS_LOCAL
    ? "GAME LIBRARY - MASTER.csv"
    : "GAME LIBRARY - MASTER.csv"
};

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

const TRILOGY_CONSOLE_MAP = {
  "Golden Axe Trilogy": "Genesis",
  "Bare Knuckle Trilogy": "Mega Drive",
  "Shinobi Trilogy Shuffler": "Genesis",
  "Shinobi Trilogy": "Genesis",
  "Shinobi Relay": "Genesis",
  "Shinobi Shuffler": "Genesis",
  "The Acclaim Shit-Fecta": "Genesis",
  "Ecco Trilogy": "Genesis",
  "Alex Kidd in Miracle World Trilogy Shuffler": "Master System",
  "Classic Sonic Trilogy": "Genesis",
  "Valis Trilogy": "Genesis"
};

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
      complete: function(results) {
        resolve(results.data || []);
      },
      error: function(err) {
        reject(err);
      }
    });
  });
}

async function loadTwitchChannelStats() {
  try {
    const response = await fetch("/.netlify/functions/twitch-channel-stats");

    if (!response.ok) {
      throw new Error(`Twitch stats request failed: ${response.status}`);
    }

    twitchChannelStats = await response.json();
  } catch (err) {
    console.error("Twitch stats load error:", err);
    twitchChannelStats = null;
  }
}

  function createStatsButton(label, value) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sc-stats-button";
    button.textContent = label;
    button.dataset.value = value;

    if (value === activeStatsType) {
      button.classList.add("active");
    }

    button.addEventListener("click", () => {
      setActiveStatsType(value);
    });

    return button;
  }

  function setActiveStatsType(value) {
    activeStatsType = value;

    [...buttonGroup.querySelectorAll(".sc-stats-button")].forEach(button => {
      button.classList.toggle("active", button.dataset.value === activeStatsType);
    });

    renderStatsPanel();
  }

  function clearResults() {
    resultsWrap.innerHTML = "";
  }
  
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

function getExpandedGameNames(gameName) {
  const cleanGame = normalizeName(gameName);
  if (!cleanGame) return [];

  return TRILOGY_MAP[cleanGame] || [cleanGame];
}

function addExpandedGamesToCountMap(gameCounts, gameName, count = 1) {
  getExpandedGameNames(gameName).forEach(game => {
    const cleanGame = normalizeName(game);
    if (!cleanGame) return;

    const gameKey = normalizeKey(cleanGame);

    if (!gameCounts.has(gameKey)) {
      gameCounts.set(gameKey, {
        name: cleanGame,
        value: 0
      });
    }

    gameCounts.get(gameKey).value += count;
  });
}

function addExpandedGamesToSet(gameSet, gameName) {
  getExpandedGameNames(gameName).forEach(game => {
    const cleanGame = normalizeName(game);
    if (cleanGame) {
      gameSet.add(normalizeKey(cleanGame));
    }
  });
}

function addExpandedGameRunner(gameRunnerMap, gameName, runnerName) {
  const runner = normalizeName(runnerName);
  if (!runner) return;

  getExpandedGameNames(gameName).forEach(game => {
    const cleanGame = normalizeName(game);
    if (!cleanGame) return;

    const gameKey = normalizeKey(cleanGame);
    const runnerKey = normalizeHandle(runner);

    if (!gameRunnerMap.has(gameKey)) {
      gameRunnerMap.set(gameKey, {
        name: cleanGame,
        runners: new Set()
      });
    }

    gameRunnerMap.get(gameKey).runners.add(runnerKey);
  });
}

function getEffectiveConsoleForGameRow(row) {
  const game = normalizeName(row.GAME);

  if (TRILOGY_CONSOLE_MAP[game]) {
    return TRILOGY_CONSOLE_MAP[game];
  }

  return normalizeName(row.CONSOLE);
}

function buildExpandedFreeForAllRows(rows) {
  let currentContext = {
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
      VIDEOURL: videoUrl || currentContext.VIDEOURL
    };
  });
}

function buildTwitchLinkHtml(name) {
  const cleanName = normalizeName(name);
  if (!cleanName) return "";

  const safeUrlName = encodeURIComponent(cleanName);

  return `<a href="https://twitch.tv/${safeUrlName}" target="_blank" rel="noopener noreferrer">${escapeHtml(cleanName)}</a>`;
}

function normalizeHandle(value) {
  return String(value || "").trim().toLowerCase();
}

function getNamesFromColumns(row, prefix, maxCount = 25) {
  const names = [];

  for (let i = 1; i <= maxCount; i++) {
    const name = normalizeName(row[`${prefix}${i}`]);
    if (name) names.push(name);
  }

  return names;
}

function rowIncludesRunner(row, memberName, maxCount = 25) {
  const target = normalizeHandle(memberName);

  for (let i = 1; i <= maxCount; i++) {
    const runner = normalizeHandle(row[`RUNNER${i}`]);
    if (runner === target) return true;
  }

  return false;
}

function extractYouTubeId(input) {
  const raw = String(input || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw);

    if (url.hostname.includes("youtu.be")) {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }

    if (url.hostname.includes("youtube.com")) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v") || "";
      }

      if (url.pathname.startsWith("/embed/")) {
        return url.pathname.split("/embed/")[1]?.split("/")[0] || "";
      }

      if (url.pathname.startsWith("/shorts/")) {
        return url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
      }

      if (url.pathname.startsWith("/live/")) {
        return url.pathname.split("/live/")[1]?.split("/")[0] || "";
      }
    }
  } catch {
    const match = raw.match(
      /(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/
    );

    return match ? match[1] : "";
  }

  return "";
}

function chunkArray(items, size) {
  const chunks = [];

  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }

  return chunks;
}

const DURATION_CACHE_KEY = "scYoutubeDurations";
const DURATION_CACHE_VERSION = 1;
const DURATION_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const DURATION_CHUNK_SIZE = 50;
const DURATION_PARALLEL_REQUESTS = 4;
const videosWithoutDuration = new Set();

function loadCachedDurations() {
  try {
    const raw = window.localStorage.getItem(DURATION_CACHE_KEY);
    if (!raw) return;

    const data = JSON.parse(raw);

    if (
      !data ||
      data.version !== DURATION_CACHE_VERSION ||
      typeof data.savedAt !== "number" ||
      Date.now() - data.savedAt > DURATION_CACHE_MAX_AGE_MS
    ) {
      window.localStorage.removeItem(DURATION_CACHE_KEY);
      return;
    }

    Object.entries(data.durations || {}).forEach(([id, seconds]) => {
      if (typeof seconds === "number") {
        videoDurationMap.set(id, seconds);
      }
    });

    (data.unavailable || []).forEach(id => {
      if (typeof id === "string") videosWithoutDuration.add(id);
    });
  } catch {
    return;
  }
}

function saveCachedDurations() {
  try {
    window.localStorage.setItem(DURATION_CACHE_KEY, JSON.stringify({
      version: DURATION_CACHE_VERSION,
      savedAt: Date.now(),
      durations: Object.fromEntries(videoDurationMap),
      unavailable: [...videosWithoutDuration]
    }));
  } catch {
    return;
  }
}

async function fetchDurationChunk(chunk) {
  try {
    const response = await fetch(
      `/api/youtube-durations?ids=${encodeURIComponent(chunk.join(","))}`
    );

    if (!response.ok) return 0;

    const data = await response.json();
    const videos = data.videos || {};

    Object.entries(videos).forEach(([id, info]) => {
      if (info && typeof info.duration_seconds === "number") {
        videoDurationMap.set(id, info.duration_seconds);
      }
    });

    chunk.forEach(id => {
      if (!videoDurationMap.has(id)) {
        videosWithoutDuration.add(id);
      }
    });

    return chunk.length;
  } catch (err) {
    console.error("youtube-durations error:", err);
    return 0;
  }
}

async function preloadAllVideoDurations() {
  loadCachedDurations();

  const ids = new Set();

  databaseRows.forEach(row => {
    const id1 = extractYouTubeId(row.VIDEOURL);
    const id2 = extractYouTubeId(row.VIDEOURL2);

    if (id1) ids.add(id1);
    if (id2) ids.add(id2);
  });

  raceData.forEach(race => {
    const raceId = extractYouTubeId(race.videoUrl);
    if (raceId) ids.add(raceId);
  });

  const missingIds = [...ids].filter(id =>
    !videoDurationMap.has(id) && !videosWithoutDuration.has(id)
  );

  if (!missingIds.length) return;

  const chunks = chunkArray(missingIds, DURATION_CHUNK_SIZE);
  let nextChunk = 0;
  let checkedTotal = 0;

  async function worker() {
    while (nextChunk < chunks.length) {
      const chunk = chunks[nextChunk];
      nextChunk++;
      checkedTotal += await fetchDurationChunk(chunk);
    }
  }

  const workerCount = Math.min(DURATION_PARALLEL_REQUESTS, chunks.length);
  await Promise.all(Array.from({ length: workerCount }, worker));

  if (checkedTotal > 0) {
    saveCachedDurations();
  }
}

function formatSecondsAsTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function calculateCurrentActiveMembers() {
  const activeMembers = new Set();

  const today = new Date();
  const oneYearAgo = new Date(today);
  oneYearAgo.setFullYear(today.getFullYear() - 1);

  function addRunnersIfRecent(dateValue, runnerNames) {
    const date = parseEventDate(dateValue);

    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;
    if (date < oneYearAgo || date > today) return;

    runnerNames.forEach(name => {
      const cleanName = normalizeName(name);
      if (cleanName) {
        activeMembers.add(normalizeHandle(cleanName));
      }
    });
  }

  databaseRows.forEach(row => {
    addRunnersIfRecent(
      row.DATE,
      getNamesFromColumns(row, "RUNNER", 25)
    );
  });

  freeForAllRows.forEach(row => {
    addRunnersIfRecent(
      row.DATE,
      getNamesFromColumns(row, "RUNNER", 25)
    );
  });

  raceData.forEach(race => {
    addRunnersIfRecent(
      race.date,
      race.runners.map(runner => runner.name)
    );
  });

  return activeMembers.size;
}

function getKnownDuration(videoId) {
  if (!videoId) return 0;
  const seconds = videoDurationMap.get(videoId);
  return typeof seconds === "number" ? seconds : 0;
}

function buildPlaytimeRankingData() {
  const totals = new Map();

  function addSeconds(handles, seconds) {
    if (!seconds) return;

    handles.forEach(handle => {
      totals.set(handle, (totals.get(handle) || 0) + seconds);
    });
  }

  databaseRows.forEach(row => {
    const seconds =
      getKnownDuration(extractYouTubeId(row.VIDEOURL)) +
      getKnownDuration(extractYouTubeId(row.VIDEOURL2));

    addSeconds(getRowRunnerHandles(row), seconds);
  });

  raceData.forEach(race => {
    addSeconds(getRaceRunnerHandles(race), getKnownDuration(extractYouTubeId(race.videoUrl)));
  });

  return getUniqueMemberNames().map(name => {
    const totalSeconds = totals.get(normalizeHandle(name)) || 0;

    return {
      name,
      value: totalSeconds,
      display: totalSeconds > 0 ? formatSecondsAsTime(totalSeconds) : "—"
    };
  })
  .filter(item => item.value > 0)
  .sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.name.localeCompare(b.name);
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

  return normalizeKey(game);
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

      for (let i = 1; i <= 21; i++) {
        const name = normalizeName(row[`RUNNER${i}`]);
        const rawTime = normalizeName(row[`RUNNER${i}TIME`]);

        if (!name) continue;

        const parsedSeconds = parseRaceFinishTime(rawTime);

        runners.push({
          name,
          time: rawTime || "",
          seconds: parsedSeconds,
          isDNF: parsedSeconds === null
        });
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

function runnerIsInRace(race, memberName) {
  const target = normalizeHandle(memberName);

  return race.runners.some(runner =>
    normalizeHandle(runner.name) === target
  );
}

function getRacesForRunner(memberName) {
  if (!racesByRunnerIndex) {
    racesByRunnerIndex = new Map();

    raceData.forEach(race => {
      getRaceRunnerHandles(race).forEach(handle => {
        if (!racesByRunnerIndex.has(handle)) {
          racesByRunnerIndex.set(handle, []);
        }

        racesByRunnerIndex.get(handle).push(race);
      });
    });
  }

  return racesByRunnerIndex.get(normalizeHandle(memberName)) || [];
}

function getConsoleForRace(race) {
  const eventName = normalizeName(race.eventName).toLowerCase();

  if (eventName.includes("sega 8")) return "Genesis";
  if (eventName.includes("mega 16")) return "Genesis";
  if (eventName.includes("sega 16")) return "Genesis";
  if (eventName.includes("master 8")) return "Master System";
  if (eventName.includes("5g game gear")) return "Game Gear";
  if (eventName.includes("saturn8lia")) return "Saturn";
  if (eventName.includes("shinobi")) return "Genesis";

  return "";
}

function destroyStatsChart() {
  currentStatsCharts.forEach(chart => chart.destroy());
  currentStatsCharts = [];
}

function buildTotalRunsRankingData() {
  return getUniqueMemberNames().map(name => {
    const entry = getMemberEntry(name);

    return {
      name,
      value: entry ? entry.mainRuns + entry.freeForAllRuns + entry.raceGames : 0
    };
  })
  .filter(item => item.value > 0)
  .sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.name.localeCompare(b.name);
  });
}

function renderTopRunsPieChart(canvas) {
  destroyStatsChart();

  const fullRanking = statsCache.totalRunsRanking;
  const ranking = fullRanking.slice(0, 10);

  const labels = ranking.map(item => item.name);
  const values = ranking.map(item => item.value);
  const totalRuns = fullRanking.reduce((sum, item) => sum + item.value, 0);

  const chart = new Chart(canvas, {
    type: "pie",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: [
          "#DD3D2D",
          "#F67E4B",
          "#FDB366",
          "#FEDA8B",
          "#EAECCC",
          "#C2E4EF",
          "#98CAE1",
          "#6EA6CD",
          "#4A7BB7",
          "#364B9A"
        ],
        borderColor: "#ffffff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || "";
              const value = context.parsed || 0;
              const percent = totalRuns
                ? ((value / totalRuns) * 100).toFixed(1)
                : "0.0";

              return `${label}: ${value} runs (${percent}% of all runs)`;
            }
          }
        }
      }
    }
  });
  
  currentStatsCharts.push(chart);  
}

function buildMostPlayedGamesRankingData() {
  return getCached("buildMostPlayedGamesRankingData", computeMostPlayedGamesRankingData);
}

function computeMostPlayedGamesRankingData() {
  const gameCounts = new Map();

  function addGame(gameName, consoleName) {
    const cleanConsole = normalizeName(consoleName);
    if (!cleanConsole) return;

    getExpandedGameNames(gameName).forEach(game => {
      const cleanGame = normalizeName(game);
      if (!cleanGame) return;

      const gameKey = `${normalizeKey(cleanGame)}__${normalizeConsoleForMatch(cleanConsole)}`;

      if (!gameCounts.has(gameKey)) {
        gameCounts.set(gameKey, {
          name: cleanGame,
          console: cleanConsole,
          value: 0
        });
      }

      gameCounts.get(gameKey).value++;
    });
  }

  databaseRows.forEach(row => {
    addGame(row.GAME, getEffectiveConsoleForGameRow(row));
  });

  freeForAllRows.forEach(row => {
    addGame(row.GAME, getEffectiveConsoleForGameRow(row));
  });

  raceData.forEach(race => {
    const raceConsole = getConsoleForRace(race);

    race.games.forEach(game => {
      addGame(game, raceConsole);
    });
  });

  return [...gameCounts.values()]
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      if (a.name !== b.name) return a.name.localeCompare(b.name);
      return a.console.localeCompare(b.console);
    });
}

function buildGamesByUniqueRunnersRankingData() {
  return getCached("buildGamesByUniqueRunnersRankingData", computeGamesByUniqueRunnersRankingData);
}

function computeGamesByUniqueRunnersRankingData() {
  const gameRunnerMap = new Map();

  function addGameRunner(gameName, runnerName) {
  addExpandedGameRunner(gameRunnerMap, gameName, runnerName);
}

  databaseRows.forEach(row => {
    const game = normalizeName(row.GAME);
    if (!game) return;

    getNamesFromColumns(row, "RUNNER", 25).forEach(runner => {
      addGameRunner(game, runner);
    });
  });

  freeForAllRows.forEach(row => {
    const game = normalizeName(row.GAME);
    if (!game) return;

    getNamesFromColumns(row, "RUNNER", 25).forEach(runner => {
      addGameRunner(game, runner);
    });
  });

  raceData.forEach(race => {
    race.games.forEach(game => {
      race.runners.forEach(runner => {
        addGameRunner(game, runner.name);
      });
    });
  });

  return [...gameRunnerMap.values()]
    .map(item => ({
      name: item.name,
      value: item.runners.size
    }))
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });
}

let memberNamesCache = null;
let memberIndexCache = null;
let racesByRunnerIndex = null;
let eventStatsCache = null;
const derivedCache = new Map();

function resetDerivedCaches() {
  memberNamesCache = null;
  memberIndexCache = null;
  racesByRunnerIndex = null;
  eventStatsCache = null;
  derivedCache.clear();
}

function getCached(key, builder) {
  if (!derivedCache.has(key)) {
    derivedCache.set(key, builder());
  }

  return derivedCache.get(key);
}

function getRowRunnerHandles(row) {
  const handles = new Set();

  for (let i = 1; i <= 25; i++) {
    const handle = normalizeHandle(row[`RUNNER${i}`]);
    if (handle) handles.add(handle);
  }

  return handles;
}

function getRaceRunnerHandles(race) {
  const handles = new Set();

  race.runners.forEach(runner => {
    const handle = normalizeHandle(runner.name);
    if (handle) handles.add(handle);
  });

  return handles;
}

function getMemberIndex() {
  if (memberIndexCache) return memberIndexCache;

  const index = new Map();

  function entryFor(handle) {
    if (!index.has(handle)) {
      index.set(handle, {
        mainRuns: 0,
        freeForAllRuns: 0,
        raceGames: 0,
        games: new Set(),
        events: new Set(),
        firstDate: null,
        lastDate: null
      });
    }

    return index.get(handle);
  }

  function addDate(entry, dateValue) {
    const date = parseEventDate(dateValue);
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return;

    if (!entry.firstDate || date < entry.firstDate) entry.firstDate = date;
    if (!entry.lastDate || date > entry.lastDate) entry.lastDate = date;
  }

  databaseRows.forEach(row => {
    const eventId = normalizeName(row.EVENTID);
    const eventName = normalizeName(row.EVENT);
    const eventKey = eventId
      ? `eventid-${eventId}`
      : (eventName ? `event-${normalizeKey(eventName)}` : "");

    getRowRunnerHandles(row).forEach(handle => {
      const entry = entryFor(handle);
      entry.mainRuns++;
      addExpandedGamesToSet(entry.games, row.GAME);
      if (eventKey) entry.events.add(eventKey);
      addDate(entry, row.DATE);
    });
  });

  freeForAllRows.forEach(row => {
    getRowRunnerHandles(row).forEach(handle => {
      const entry = entryFor(handle);
      entry.freeForAllRuns++;
      addExpandedGamesToSet(entry.games, row.GAME);
    });
  });

  raceData.forEach(race => {
    const raceEventKey = race.eventId
      ? `race-eventid-${race.eventId}`
      : (race.eventName ? `race-event-${normalizeKey(race.eventName)}` : "");

    getRaceRunnerHandles(race).forEach(handle => {
      const entry = entryFor(handle);
      entry.raceGames += race.games.length;
      race.games.forEach(game => {
        addExpandedGamesToSet(entry.games, game);
      });
      if (raceEventKey) entry.events.add(raceEventKey);
      addDate(entry, race.date);
    });
  });

  memberIndexCache = index;
  return index;
}

function getMemberEntry(name) {
  return getMemberIndex().get(normalizeHandle(name)) || null;
}

function getUniqueMemberNames() {
  if (memberNamesCache) return memberNamesCache;

  const nameMap = new Map();

  function addName(name) {
    const clean = normalizeName(name);
    if (!clean) return;

    const key = normalizeHandle(clean);

    if (!nameMap.has(key)) {
      nameMap.set(key, clean);
    }
  }

  databaseRows.forEach(row => {
    getNamesFromColumns(row, "RUNNER", 25).forEach(addName);
  });

  freeForAllRows.forEach(row => {
    getNamesFromColumns(row, "RUNNER", 25).forEach(addName);
  });

  raceData.forEach(race => {
    race.runners.forEach(runner => {
      addName(runner.name);
    });
  });

  memberNamesCache = [...nameMap.values()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );

  return memberNamesCache;
}

function buildUniqueGamesRankingData() {
  return getUniqueMemberNames().map(name => {
    const entry = getMemberEntry(name);

    return {
      name,
      value: entry ? entry.games.size : 0
    };
  }).sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.name.localeCompare(b.name);
  });
}

function buildEventsRankingData() {
  return getUniqueMemberNames().map(name => {
    const entry = getMemberEntry(name);

    return {
      name,
      value: entry ? entry.events.size : 0
    };
  }).sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.name.localeCompare(b.name);
  });
}

function buildActiveMembersByYearData() {
  const yearMembers = new Map();

  function addMemberForYear(dateValue, runnerName) {
    const date = parseEventDate(dateValue);
    const runner = normalizeName(runnerName);

    if (!date || !runner) return;

    const year = String(date.getFullYear());
    const runnerKey = normalizeHandle(runner);

    if (!yearMembers.has(year)) {
      yearMembers.set(year, new Set());
    }

    yearMembers.get(year).add(runnerKey);
  }

  databaseRows.forEach(row => {
    getNamesFromColumns(row, "RUNNER", 25).forEach(runner => {
      addMemberForYear(row.DATE, runner);
    });
  });

  freeForAllRows.forEach(row => {
    getNamesFromColumns(row, "RUNNER", 25).forEach(runner => {
      addMemberForYear(row.DATE, runner);
    });
  });

  raceData.forEach(race => {
    race.runners.forEach(runner => {
      addMemberForYear(race.date, runner.name);
    });
  });

  return [...yearMembers.entries()]
    .map(([year, members]) => ({
      year,
      count: members.size
    }))
    .sort((a, b) => Number(a.year) - Number(b.year));
}

function buildMostPlayedConsolesRankingData() {
  return getCached("buildMostPlayedConsolesRankingData", computeMostPlayedConsolesRankingData);
}

function computeMostPlayedConsolesRankingData() {
  const consoleCounts = new Map();

  function addConsole(consoleName, count = 1) {
    const cleanConsole = normalizeName(consoleName);
    if (!cleanConsole) return;

    const consoleKey = normalizeKey(cleanConsole);

    if (!consoleCounts.has(consoleKey)) {
      consoleCounts.set(consoleKey, {
        name: cleanConsole,
        value: 0
      });
    }

    consoleCounts.get(consoleKey).value += count;
  }

  databaseRows.forEach(row => {
    addConsole(row.CONSOLE);
  });

  freeForAllRows.forEach(row => {
    addConsole(row.CONSOLE);
  });

  raceData.forEach(race => {
    const raceConsole = getConsoleForRace(race);
    if (!raceConsole) return;

    race.games.forEach(game => {
      if (normalizeName(game)) {
        addConsole(raceConsole);
      }
    });
  });

  return [...consoleCounts.values()]
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });
}

function parseEventDate(dateStr) {
  const raw = normalizeName(dateStr);
  if (!raw) return null;

  const parts = raw.split("/");
  if (parts.length !== 3) return null;

  const month = parseInt(parts[0], 10);
  const day = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);

  if (
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    Number.isNaN(year)
  ) {
    return null;
  }

  return new Date(year, month - 1, day);
}

function formatActiveDuration(firstDate, lastDate) {
  if (!firstDate || !lastDate) return "—";

  let years = lastDate.getFullYear() - firstDate.getFullYear();
  let months = lastDate.getMonth() - firstDate.getMonth();
  let days = lastDate.getDate() - firstDate.getDate();

  if (days < 0) {
    months--;

    const previousMonthLastDay = new Date(
      lastDate.getFullYear(),
      lastDate.getMonth(),
      0
    ).getDate();

    days += previousMonthLastDay;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0 && months === 0 && days === 0) {
    days = 1;
  }

  const parts = [];

  if (years > 0) {
    parts.push(`${years}y`);
  }

  if (months > 0) {
    parts.push(`${months}m`);
  }

  if (days > 0 || !parts.length) {
    parts.push(`${days}d`);
  }

  return parts.join(" ");
}

function getActiveDateRangeForRunner(memberName) {
  const entry = getMemberEntry(memberName);

  if (!entry || !entry.firstDate || !entry.lastDate) {
    return null;
  }

  return {
    firstDate: entry.firstDate,
    lastDate: entry.lastDate,
    daysActive: Math.max(
      1,
      Math.floor((entry.lastDate - entry.firstDate) / 86400000)
    )
  };
}

function calculateTotalBroadcastSeconds() {
  const videoIds = new Set();

  databaseRows.forEach(row => {
    const id1 = extractYouTubeId(row.VIDEOURL);
    const id2 = extractYouTubeId(row.VIDEOURL2);

    if (id1) videoIds.add(id1);
    if (id2) videoIds.add(id2);
  });

  raceData.forEach(race => {
    const raceId = extractYouTubeId(race.videoUrl);
    if (raceId) videoIds.add(raceId);
  });

  let totalSeconds = 0;

  videoIds.forEach(id => {
    const seconds = videoDurationMap.get(id);

    if (typeof seconds === "number") {
      totalSeconds += seconds;
    }
  });

  return totalSeconds;
}

function formatBroadcastTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours.toLocaleString()}h ${String(minutes).padStart(2, "0")}m`;
  }

  return `${minutes}m`;
}

function buildMostPlayedGamesForConsoleRankingData(consoleName) {
  return getCached(`consoleGames|${consoleName}`, () => computeMostPlayedGamesForConsoleRankingData(consoleName));
}

function computeMostPlayedGamesForConsoleRankingData(consoleName) {
  const selectedConsole = normalizeConsoleForMatch(consoleName);
  const gameCounts = new Map();

  function addGame(gameName) {
  addExpandedGamesToCountMap(gameCounts, gameName);
}

databaseRows.forEach(row => {
  if (normalizeConsoleForMatch(getEffectiveConsoleForGameRow(row)) !== selectedConsole) return;
  addGame(row.GAME);
});

freeForAllRows.forEach(row => {
  if (normalizeConsoleForMatch(getEffectiveConsoleForGameRow(row)) !== selectedConsole) return;
  addGame(row.GAME);
});

  raceData.forEach(race => {
    if (normalizeConsoleForMatch(getConsoleForRace(race)) !== selectedConsole) return;

    race.games.forEach(game => {
      addGame(game);
    });
  });

  return [...gameCounts.values()]
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });
}

function normalizeGameForLibraryMatch(value) {
  return normalizeName(value)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function normalizeConsoleForMatch(value) {
  const clean = normalizeName(value).toLowerCase();

  if (clean === "mega drive") return "genesis";
  if (clean === "genesis") return "genesis";

  if (clean === "mega cd") return "sega cd";
  if (clean === "sega cd") return "sega cd";

  return clean;
}

function calculateTotalRuns() {
  const mainDatabaseRuns = databaseRows.length;
  const raceDatabaseRuns = raceData.length;

  return mainDatabaseRuns + raceDatabaseRuns;
}

function getLibraryGamesForConsole(consoleName) {
  const games = [];

  gameLibraryRows.forEach(row => {
    const game = normalizeName(row[consoleName]);
    if (game) games.push(game);
  });

  return games;
}

function buildConsoleLibraryCoverageData(consoleName) {
  return getCached(`consoleCoverage|${consoleName}`, () => computeConsoleLibraryCoverageData(consoleName));
}

function computeConsoleLibraryCoverageData(consoleName) {
  const selectedConsole = normalizeConsoleForMatch(consoleName);

  const libraryGames = getLibraryGamesForConsole(consoleName);

  const libraryMap = new Map();

  libraryGames.forEach(game => {
    const key = normalizeGameForLibraryMatch(game);
    if (!key) return;

    if (!libraryMap.has(key)) {
      libraryMap.set(key, game);
    }
  });

  const mainShowcased = new Set();
  const otherShowcased = new Set();

  databaseRows.forEach(row => {
    if (normalizeConsoleForMatch(row.CONSOLE) !== selectedConsole) return;

    getExpandedGameNames(row.GAME).forEach(game => {
  const gameKey = normalizeGameForLibraryMatch(game);
  if (gameKey && libraryMap.has(gameKey)) {
    mainShowcased.add(gameKey);
  }
});
  });

  freeForAllRows.forEach(row => {
    if (normalizeConsoleForMatch(row.CONSOLE) !== selectedConsole) return;

    getExpandedGameNames(row.GAME).forEach(game => {
  const gameKey = normalizeGameForLibraryMatch(game);
  if (gameKey && libraryMap.has(gameKey) && !mainShowcased.has(gameKey)) {
    otherShowcased.add(gameKey);
  }
});
  });

  raceData.forEach(race => {
    if (normalizeConsoleForMatch(getConsoleForRace(race)) !== selectedConsole) return;

    race.games.forEach(game => {
      getExpandedGameNames(game).forEach(expandedGame => {
  const gameKey = normalizeGameForLibraryMatch(expandedGame);
  if (gameKey && libraryMap.has(gameKey) && !mainShowcased.has(gameKey)) {
    otherShowcased.add(gameKey);
  }
});
    });
  });

  const uniquelyShowcasedGames = [...mainShowcased]
    .map(key => libraryMap.get(key))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const raceSpecialGames = [...otherShowcased]
    .map(key => libraryMap.get(key))
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const yetToBeShowcasedGames = [...libraryMap.entries()]
    .filter(([key]) => !mainShowcased.has(key) && !otherShowcased.has(key))
    .map(([, game]) => game)
    .sort((a, b) => a.localeCompare(b));

  const totalLibrary = libraryMap.size;

  return {
    labels: [
      "Uniquely Showcased",
      "Race / Special Event",
      "Yet to Be Showcased"
    ],
    values: [
      uniquelyShowcasedGames.length,
      raceSpecialGames.length,
      yetToBeShowcasedGames.length
    ],
    totalLibrary,
    uniquelyShowcasedGames,
    raceSpecialGames,
    yetToBeShowcasedGames
  };
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") return "—";
  return Number(value).toLocaleString();
}

function formatDateText(dateStr) {
  const date = new Date(dateStr);
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function formatChannelAge(createdAt) {
  const startDate = createdAt
    ? new Date(createdAt)
    : new Date(2019, 3, 30);

  const today = new Date();

  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    return "—";
  }

  let years = today.getFullYear() - startDate.getFullYear();
  let months = today.getMonth() - startDate.getMonth();
  let days = today.getDate() - startDate.getDate();

  if (days < 0) {
    months--;

    const previousMonthLastDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      0
    ).getDate();

    days += previousMonthLastDay;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  const parts = [];

  if (years > 0) {
    parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  }

  if (months > 0) {
    parts.push(`${months} ${months === 1 ? "month" : "months"}`);
  }

  if (days > 0 || !parts.length) {
    parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  }

  return parts.join(", ");
}

function buildTwitchStatCard(label, value, subtext = "") {
  const card = document.createElement("div");
  card.className = "sc-twitch-stat-card";

  card.innerHTML = `
    <div class="sc-twitch-stat-label">${escapeHtml(label)}</div>
    <div class="sc-twitch-stat-value">${escapeHtml(value)}</div>
    ${subtext ? `<div class="sc-twitch-stat-sub">${escapeHtml(subtext)}</div>` : ""}
  `;

  return card;
}

function buildSegaCrewTwitchStatsPanel() {
  const wrap = document.createElement("div");
  wrap.className = "sc-twitch-stats-wrap";

  if (!twitchStatsReady) {
  const msg = document.createElement("p");
  msg.className = "sc-results-message";
  msg.textContent = "Loading Twitch channel stats...";
  wrap.appendChild(msg);
  return wrap;
}

if (!twitchChannelStats || twitchChannelStats.error) {
  const msg = document.createElement("p");
  msg.className = "sc-results-message";
  msg.textContent = "Could not load Twitch channel stats.";
  wrap.appendChild(msg);
  return wrap;
}

  const channel = twitchChannelStats.channel || {};
  const live = twitchChannelStats.live || {};
  const clips = twitchChannelStats.recentClips || [];

  const header = document.createElement("div");
  header.className = "sc-twitch-channel-header";

  header.innerHTML = `
    ${channel.profileImageUrl ? `
      <img class="sc-twitch-channel-avatar" src="${escapeHtml(channel.profileImageUrl)}" alt="">
    ` : ""}
    <div class="sc-twitch-channel-info">
      <h3>${escapeHtml(channel.displayName || "Sega Crew")}</h3>
      <p>${escapeHtml(channel.description || "Twitch channel statistics")}</p>
    </div>
  `;

  const statGrid = document.createElement("div");
  statGrid.className = "sc-twitch-stat-grid";

  statGrid.appendChild(
    buildTwitchStatCard(
      "Followers",
      formatNumber(channel.followers)
    )
  );

  const totalBroadcastSeconds = calculateTotalBroadcastSeconds();

statGrid.appendChild(
  buildTwitchStatCard(
    "Total Broadcast Time",
    formatBroadcastTime(totalBroadcastSeconds),
  )
);

  statGrid.appendChild(
    buildTwitchStatCard(
      "Account Created",
      formatDateText(channel.createdAt)
    )
  );

  statGrid.appendChild(
  buildTwitchStatCard(
    "Total Runs",
    formatNumber(calculateTotalRuns())
  )
);

  statGrid.appendChild(
  buildTwitchStatCard(
    "Current Active Members",
    formatNumber(calculateCurrentActiveMembers()),
  )
);


statGrid.appendChild(
  buildTwitchStatCard(
    "Channel Age",
    formatChannelAge(channel.createdAt),
  )
);

  wrap.appendChild(header);
  wrap.appendChild(statGrid);
  wrap.appendChild(buildSegaCrewEventStatsTables());
  wrap.appendChild(buildRecentTwitchClipsTable(clips));

  return wrap;
}

function buildRecentTwitchClipsTable(clips) {
  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box sc-twitch-clips-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "TOP TWITCH CLIPS";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th>DATE</th>
      <th>TITLE</th>
      <th>CREATOR</th>
      <th>DURATION</th>
      <th>VIEWS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  if (!clips.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="5">No recent clips found.</td>`;
    tbody.appendChild(tr);
  } else {
    clips.forEach(clip => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${escapeHtml(formatDateText(clip.createdAt))}</td>
        <td>
          <a href="${escapeHtml(clip.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(clip.title)}
          </a>
        </td>
        <td>${escapeHtml(clip.creatorName || "—")}</td>
        <td>${escapeHtml(clip.duration ? `${Math.round(clip.duration)}s` : "—")}</td>
        <td>${escapeHtml(formatNumber(clip.viewCount))}</td>
      `;

      tbody.appendChild(tr);
    });
  }

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildSegaCrewEventStatsData() {
  if (!eventStatsCache) {
    eventStatsCache = computeSegaCrewEventStatsData();
  }

  return eventStatsCache;
}

function computeSegaCrewEventStatsData() {
  const eventStats = new Map();

  function getOrCreateEvent(source, eventId, eventName) {
    const cleanEventName = normalizeName(eventName);
    const cleanEventId = normalizeName(eventId);

    if (!cleanEventName && !cleanEventId) return null;

    const key = cleanEventId
      ? `${source}-eventid-${cleanEventId}`
      : `${source}-event-${normalizeKey(cleanEventName)}`;

    if (!eventStats.has(key)) {
      eventStats.set(key, {
        key,
        name: cleanEventName || cleanEventId,
        runners: new Set(),
        games: 0,
        videoIds: new Set()
      });
    }

    return eventStats.get(key);
  }

  databaseRows.forEach(row => {
    const event = getOrCreateEvent("main", row.EVENTID, row.EVENT);
    if (!event) return;

    getNamesFromColumns(row, "RUNNER", 25).forEach(runner => {
      const cleanRunner = normalizeHandle(runner);
      if (cleanRunner) event.runners.add(cleanRunner);
    });

    event.games += getExpandedGameNames(row.GAME).length;

    const id1 = extractYouTubeId(row.VIDEOURL);
    const id2 = extractYouTubeId(row.VIDEOURL2);

    if (id1) event.videoIds.add(id1);
    if (id2) event.videoIds.add(id2);
  });

  raceData.forEach(race => {
    const event = getOrCreateEvent("race", race.eventId, race.eventName);
    if (!event) return;

    race.runners.forEach(runner => {
      const cleanRunner = normalizeHandle(runner.name);
      if (cleanRunner) event.runners.add(cleanRunner);
    });

    event.games += race.games.reduce((sum, game) => {
  return sum + getExpandedGameNames(game).length;
}, 0);

    const raceId = extractYouTubeId(race.videoUrl);
    if (raceId) event.videoIds.add(raceId);
  });

  return [...eventStats.values()].map(event => {
    let totalSeconds = 0;

    event.videoIds.forEach(id => {
      const seconds = videoDurationMap.get(id);
      if (typeof seconds === "number") {
        totalSeconds += seconds;
      }
    });

    return {
      name: event.name,
      runnerCount: event.runners.size,
      gameCount: event.games,
      totalSeconds,
      totalTimeDisplay: formatBroadcastTime(totalSeconds)
    };
  });
}

function isShinobiMonthlyRace(race) {
  return normalizeName(race.eventName).toLowerCase().includes("shinobi iii monthly");
}

function buildTimeActiveRankingData() {
  const members = getUniqueMemberNames();

  return members.map(name => {
    const range = getActiveDateRangeForRunner(name);

    return {
      name,
      value: range ? range.daysActive : null,
      firstDate: range?.firstDate || null,
      lastDate: range?.lastDate || null,
      display: range
        ? formatActiveDuration(range.firstDate, range.lastDate)
        : "—"
    };
  })
  .filter(item => item.value !== null)
  .sort((a, b) => {
    if (b.value !== a.value) return b.value - a.value;
    return a.name.localeCompare(b.name);
  });
}

function getRacePlacements(race) {
  const results = race.runners
    .filter(runner => normalizeName(runner.name))
    .map(runner => ({
      name: runner.name,
      time: runner.time,
      seconds: runner.seconds,
      isDNF: runner.isDNF
    }));

  results.sort((a, b) => {
    if (a.isDNF && b.isDNF) return 0;
    if (a.isDNF) return 1;
    if (b.isDNF) return -1;
    return a.seconds - b.seconds;
  });

  return results.map((runner, index) => ({
    ...runner,
    place: index + 1
  }));
}

function buildMostRacesRankingData() {
  return getUniqueMemberNames()
    .map(name => ({
      name,
      value: getRacesForRunner(name)
        .filter(race => !isShinobiMonthlyRace(race))
        .length
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });
}

function buildMostRaceWinsRankingData() {
  const winsByHandle = new Map();

  raceData.forEach(race => {
    if (isShinobiMonthlyRace(race)) return;

    const placements = getRacePlacements(race);

    getRaceRunnerHandles(race).forEach(handle => {
      const runnerResult = placements.find(
        item => normalizeHandle(item.name) === handle
      );

      if (runnerResult && runnerResult.place === 1 && !runnerResult.isDNF) {
        winsByHandle.set(handle, (winsByHandle.get(handle) || 0) + 1);
      }
    });
  });

  return getUniqueMemberNames()
    .map(name => ({
      name,
      value: winsByHandle.get(normalizeHandle(name)) || 0
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name);
    });
}

function addGameForRunner(runnerStats, runnerName, gameName) {
  const runner = normalizeName(runnerName);
  const game = normalizeName(gameName);

  if (!runner || !game) return;

  const runnerKey = normalizeKey(runner);
  const gameKey = normalizeKey(game);

  if (!runnerStats.has(runnerKey)) {
    runnerStats.set(runnerKey, {
      name: runner,
      games: new Set()
    });
  }

  runnerStats.get(runnerKey).games.add(gameKey);
}

function renderConsoleLibraryCoverageChart(canvas, consoleName) {
  const coverage = buildConsoleLibraryCoverageData(consoleName);

  const chart = new Chart(canvas, {
    type: "pie",
    data: {
      labels: coverage.labels,
      datasets: [{
        data: coverage.values,
        radius: "75%",
        backgroundColor: [
          "#4A7BB7",
          "#FEDA8B",
          "#D9D9D9"
          
          
        ],
        borderColor: "#ffffff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom"
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || "";
              const value = context.parsed || 0;
              const percent = coverage.totalLibrary
                ? ((value / coverage.totalLibrary) * 100).toFixed(1)
                : "0.0";

              return `${label}: ${value} games (${percent}% of library)`;
            }
          }
        }
      }
    }
  });

  currentStatsCharts.push(chart);
}

function buildMostUniqueGamesTable() {
  const data = statsCache.uniqueGamesRanking.slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST UNIQUE GAMES PLAYED";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>GAMES</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
  const tr = document.createElement("tr");

  tr.innerHTML = `
    <td>${index + 1}</td>
    <td>${buildTwitchLinkHtml(item.name)}</td>
    <td>${escapeHtml(item.value)}</td>
  `;

  tbody.appendChild(tr);
});

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildMostEventsTable() {
  const data = statsCache.eventsRanking.slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST EVENTS";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>EVENTS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
  const tr = document.createElement("tr");

  tr.innerHTML = `
    <td>${index + 1}</td>
    <td>${buildTwitchLinkHtml(item.name)}</td>
    <td>${escapeHtml(item.value)}</td>
  `;

  tbody.appendChild(tr);
});

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildLongestActiveMembersTable() {
  const data = statsCache.timeActiveRanking.slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "LONGEST ACTIVE MEMBERS";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>TIME</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${buildTwitchLinkHtml(item.name)}</td>
      <td>${escapeHtml(item.display)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildTopRunsPieChartCard() {
  const wrap = document.createElement("div");
  wrap.className = "sc-stats-visual-card";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "TOP 10 MEMBERS BY TOTAL GAMES PLAYED";

  const chartWrap = document.createElement("div");
  chartWrap.className = "sc-stats-chart-wrap";

  const canvas = document.createElement("canvas");
  canvas.className = "sc-stats-chart-canvas";

  chartWrap.appendChild(canvas);
  wrap.appendChild(title);
  wrap.appendChild(chartWrap);

  requestAnimationFrame(() => {
    renderTopRunsPieChart(canvas);
  });

  return wrap;
}

function buildMostRacesTable() {
  const data = statsCache.mostRacesRanking.slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST RACES";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>RACES</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${buildTwitchLinkHtml(item.name)}</td>
      <td>${escapeHtml(item.value)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildMostRaceWinsTable() {
  const data = statsCache.raceWinsRanking.slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST RACE WINS";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>WINS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${buildTwitchLinkHtml(item.name)}</td>
      <td>${escapeHtml(item.value)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function renderActiveMembersByYearBarChart(canvas) {
  const data = statsCache.activeMembersByYear;

  const labels = data.map(item => item.year);
  const values = data.map(item => item.count);

  const chart = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Active Members",
        data: values,
        backgroundColor: "#4A7BB7",
        borderColor: "#083a8c",
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed.y || 0;
              return `${value} unique active member${value === 1 ? "" : "s"}`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });

  currentStatsCharts.push(chart);
}

function buildActiveMembersByYearChartCard() {
  const wrap = document.createElement("div");
  wrap.className = "sc-stats-visual-card";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "ACTIVE MEMBERS BY YEAR";

  const chartWrap = document.createElement("div");
  chartWrap.className = "sc-stats-chart-wrap";

  const canvas = document.createElement("canvas");
  canvas.className = "sc-stats-chart-canvas";

  chartWrap.appendChild(canvas);
  wrap.appendChild(title);
  wrap.appendChild(chartWrap);

  requestAnimationFrame(() => {
    renderActiveMembersByYearBarChart(canvas);
  });

  return wrap;
}

function buildTotalPlaytimeTable() {
  const data = playtimeStatsReady
  ? statsCache.playtimeRanking.slice(0, 5)
  : [];

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box sc-stats-playtime-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "TOTAL PLAYTIME";
  
  if (!playtimeStatsReady) {
  const msg = document.createElement("p");
  msg.className = "sc-results-message";
  msg.textContent = "Loading playtime...";
  tableBox.appendChild(title);
  tableBox.appendChild(msg);
  return tableBox;
}

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>RUNNER</th>
      <th>TIME</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${buildTwitchLinkHtml(item.name)}</td>
      <td>${escapeHtml(item.display)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildMostPlayedGamesTable() {
  const data = buildMostPlayedGamesRankingData().slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST PLAYED GAMES";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>GAME</th>
      <th>RUNS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.value)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildMostPlayedConsolesTable() {
  const data = buildMostPlayedConsolesRankingData().slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "MOST PLAYED CONSOLES";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>CONSOLE</th>
      <th>RUNS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.value)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildGamesByUniqueRunnersTable() {
  const data = buildGamesByUniqueRunnersRankingData().slice(0, 5);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = "GAMES WITH MOST RUNNERS";

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>GAME</th>
      <th>RUNNERS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  data.forEach((item, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHtml(item.name)}</td>
      <td>${escapeHtml(item.value)}</td>
    `;

    tbody.appendChild(tr);
  });

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}


function buildConsoleStatsCard() {
  const card = document.createElement("div");
  card.className = "sc-console-stats-card";

  const title = document.createElement("div");
  title.className = "sc-console-stats-title";
  title.textContent = "CONSOLE SPECIFIC STATISTICS";

  const controls = document.createElement("div");
  controls.className = "sc-console-stats-controls";

  const dropdown = document.createElement("div");
  dropdown.className = "sc-dropdown sc-console-dropdown";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "sc-dropdown-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.textContent = activeConsoleStatsType;

  const menu = document.createElement("div");
  menu.className = "sc-dropdown-menu";
  menu.setAttribute("role", "listbox");

  const consoles = [
    "Master System",
    "Genesis",
    "Game Gear",
    "Sega CD",
    "Sega 32X",
    "Saturn",
    "Dreamcast"
  ];

  consoles.forEach(consoleName => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "sc-dropdown-item";
    item.textContent = consoleName;
    item.dataset.value = consoleName;

    item.addEventListener("click", () => {
      activeConsoleStatsType = consoleName;
      trigger.textContent = consoleName;
      closeConsoleStatsMenu(dropdown, trigger);
      renderConsoleStatsBody(body);
    });

    menu.appendChild(item);
  });

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();

    if (dropdown.classList.contains("open")) {
      closeConsoleStatsMenu(dropdown, trigger);
    } else {
      openConsoleStatsMenu(dropdown, trigger, menu);
    }
  });

  const body = document.createElement("div");
  body.className = "sc-console-stats-body";

  dropdown.appendChild(trigger);
  dropdown.appendChild(menu);

  controls.appendChild(dropdown);

  card.appendChild(title);
  card.appendChild(controls);
  card.appendChild(body);

  renderConsoleStatsBody(body);

  return card;
}

function openConsoleStatsMenu(dropdown, trigger, menu) {
  dropdown.classList.add("open");
  trigger.setAttribute("aria-expanded", "true");

  requestAnimationFrame(() => {
    const selectedItem = [...menu.querySelectorAll(".sc-dropdown-item")].find(
      item => normalizeName(item.dataset.value) === activeConsoleStatsType
    );

    if (selectedItem) {
      selectedItem.scrollIntoView({ block: "center" });
    }
  });
}

function closeConsoleStatsMenu(dropdown, trigger) {
  dropdown.classList.remove("open");
  trigger.setAttribute("aria-expanded", "false");
}

function renderConsoleStatsBody(container) {
  container.innerHTML = "";

  const consoleStatsGrid = document.createElement("div");
  consoleStatsGrid.className = "sc-console-specific-layout";

  consoleStatsGrid.appendChild(
    buildConsoleMostPlayedGamesTable(activeConsoleStatsType)
  );

  consoleStatsGrid.appendChild(
    buildConsoleLibraryCoverageChart(activeConsoleStatsType)
  );

  const libraryTables = buildConsoleLibraryTables(activeConsoleStatsType);

  container.appendChild(consoleStatsGrid);
  container.appendChild(libraryTables);
}

function renderStatsPanel() {
  clearResults();
  destroyStatsChart();

  const card = document.createElement("div");
  card.className = "sc-stats-panel";

  const title = document.createElement("h3");
  title.className = "sc-results-title";

  if (activeStatsType === "member") {
    title.textContent = "Member Stats";

    const statsGrid = document.createElement("div");
    statsGrid.className = "sc-stats-table-grid";

    statsGrid.appendChild(buildMostUniqueGamesTable());
    statsGrid.appendChild(buildMostEventsTable());
    statsGrid.appendChild(buildLongestActiveMembersTable());
    
    const visualSection = document.createElement("div");
    visualSection.className = "sc-stats-visual-section";
    visualSection.appendChild(buildTopRunsPieChartCard());
    visualSection.appendChild(buildActiveMembersByYearChartCard());

    const raceStatsGrid = document.createElement("div");
    raceStatsGrid.className = "sc-stats-table-grid sc-stats-table-grid-secondary";

    raceStatsGrid.appendChild(buildMostRacesTable());
    raceStatsGrid.appendChild(buildMostRaceWinsTable());
    raceStatsGrid.appendChild(buildTotalPlaytimeTable());

    card.appendChild(statsGrid);
    card.appendChild(raceStatsGrid);
    card.appendChild(visualSection);
    
  } else if (activeStatsType === "game") {
  title.textContent = "Game Stats";

  const statsGrid = document.createElement("div");
  statsGrid.className = "sc-stats-table-grid";

  statsGrid.appendChild(buildMostPlayedGamesTable());
  statsGrid.appendChild(buildMostPlayedConsolesTable());
  statsGrid.appendChild(buildGamesByUniqueRunnersTable());

  const consoleStatsCard = buildConsoleStatsCard();

  card.appendChild(statsGrid);
  card.appendChild(consoleStatsCard);

  }  else {
  title.textContent = "Sega Crew Stats";

  card.appendChild(buildSegaCrewTwitchStatsPanel());
}

  resultsWrap.appendChild(card);
}

function buildConsoleMostPlayedGamesTable(consoleName) {
  const data = buildMostPlayedGamesForConsoleRankingData(consoleName).slice(0, 10);

  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box sc-console-specific-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = `MOST PLAYED ${consoleName.toUpperCase()} GAMES`;

  const table = document.createElement("table");
  table.className = "sc-stats-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>GAME</th>
      <th>RUNS</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  if (!data.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="3">No games found.</td>`;
    tbody.appendChild(tr);
  } else {
    data.forEach((item, index) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.value)}</td>
      `;

      tbody.appendChild(tr);
    });
  }

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildConsoleLibraryCoverageChart(consoleName) {
  const chartWrap = document.createElement("div");
  chartWrap.className = "sc-console-library-chart-wrap";

  const canvas = document.createElement("canvas");
  canvas.className = "sc-console-library-chart-canvas";

  chartWrap.appendChild(canvas);

  requestAnimationFrame(() => {
    renderConsoleLibraryCoverageChart(canvas, consoleName);
  });

  return chartWrap;
}

function buildConsoleLibraryListTable(titleText, games) {
  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box sc-console-library-list-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = `${titleText} (${games.length})`;

  const tableWrap = document.createElement("div");
  tableWrap.className = "sc-console-library-list-scroll";

  const table = document.createElement("table");
  table.className = "sc-stats-table sc-console-library-list-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>GAME</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  if (!games.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="2">No games found.</td>`;
    tbody.appendChild(tr);
  } else {
    games.forEach((game, index) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${escapeHtml(game)}</td>
      `;

      tbody.appendChild(tr);
    });
  }

  table.appendChild(thead);
  table.appendChild(tbody);

  tableWrap.appendChild(table);
  tableBox.appendChild(title);
  tableBox.appendChild(tableWrap);

  return tableBox;
}

function buildConsoleLibraryTables(consoleName) {
  const coverage = buildConsoleLibraryCoverageData(consoleName);

  const tablesWrap = document.createElement("div");
  tablesWrap.className = "sc-stats-table-grid sc-console-library-tables-grid";

  tablesWrap.appendChild(
    buildConsoleLibraryListTable(
      "UNIQUELY SHOWCASED",
      coverage.uniquelyShowcasedGames
    )
  );

  tablesWrap.appendChild(
    buildConsoleLibraryListTable(
      "RACE / SPECIAL EVENT",
      coverage.raceSpecialGames
    )
  );

  tablesWrap.appendChild(
    buildConsoleLibraryListTable(
      "YET TO BE SHOWCASED",
      coverage.yetToBeShowcasedGames
    )
  );

  return tablesWrap;
}

function buildTopEventsByRunnersTable() {
  const data = buildSegaCrewEventStatsData()
    .filter(item => item.runnerCount > 0)
    .sort((a, b) => {
      if (b.runnerCount !== a.runnerCount) return b.runnerCount - a.runnerCount;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 5);

  return buildSegaCrewEventStatsTable(
    "TOP EVENTS BY RUNNERS",
    "RUNNERS",
    data,
    item => item.runnerCount
  );
}

function buildTopEventsByGamesTable() {
  const data = buildSegaCrewEventStatsData()
    .filter(item => item.gameCount > 0)
    .sort((a, b) => {
      if (b.gameCount !== a.gameCount) return b.gameCount - a.gameCount;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 5);

  return buildSegaCrewEventStatsTable(
    "TOP EVENTS BY GAMES",
    "GAMES",
    data,
    item => item.gameCount
  );
}

function buildLongestEventsTable() {
  const data = buildSegaCrewEventStatsData()
    .filter(item => item.totalSeconds > 0)
    .sort((a, b) => {
      if (b.totalSeconds !== a.totalSeconds) return b.totalSeconds - a.totalSeconds;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 5);

  return buildSegaCrewEventStatsTable(
    "LONGEST EVENTS",
    "TIME",
    data,
    item => item.totalTimeDisplay
  );
}

function buildSegaCrewEventStatsTable(titleText, valueHeader, data, getValue) {
  const tableBox = document.createElement("div");
  tableBox.className = "sc-stats-table-box sc-sega-crew-event-table-box";

  const title = document.createElement("div");
  title.className = "sc-stats-table-title";
  title.textContent = titleText;

  const table = document.createElement("table");
  table.className = "sc-stats-table sc-sega-crew-event-table";

  const thead = document.createElement("thead");
  thead.innerHTML = `
    <tr>
      <th></th>
      <th>EVENT</th>
      <th>${escapeHtml(valueHeader)}</th>
    </tr>
  `;

  const tbody = document.createElement("tbody");

  if (!data.length) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="3">No event data found.</td>`;
    tbody.appendChild(tr);
  } else {
    data.forEach((item, index) => {
      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(getValue(item))}</td>
      `;

      tbody.appendChild(tr);
    });
  }

  table.appendChild(thead);
  table.appendChild(tbody);

  tableBox.appendChild(title);
  tableBox.appendChild(table);

  return tableBox;
}

function buildSegaCrewEventStatsTables() {
  const grid = document.createElement("div");
  grid.className = "sc-stats-table-grid sc-sega-crew-event-stats-grid";

  grid.appendChild(buildTopEventsByRunnersTable());
  grid.appendChild(buildTopEventsByGamesTable());
  grid.appendChild(buildLongestEventsTable());

  return grid;
}

function buildInitialStatsCache() {
  statsCache.uniqueGamesRanking = buildUniqueGamesRankingData();
  statsCache.eventsRanking = buildEventsRankingData();
  statsCache.timeActiveRanking = buildTimeActiveRankingData();
  statsCache.totalRunsRanking = buildTotalRunsRankingData();
  statsCache.mostRacesRanking = buildMostRacesRankingData();
  statsCache.raceWinsRanking = buildMostRaceWinsRankingData();
  statsCache.activeMembersByYear = buildActiveMembersByYearData();
}

function buildPlaytimeStatsCache() {
  statsCache.playtimeRanking = buildPlaytimeRankingData();
  eventStatsCache = null;
  playtimeStatsReady = true;
}

function refreshAfterPlaytimeLoaded() {
  if (activeStatsType === "crew") {
    renderStatsPanel();
    return;
  }

  if (activeStatsType === "member") {
    const existing = resultsWrap.querySelector(".sc-stats-playtime-box");
    if (existing) {
      existing.replaceWith(buildTotalPlaytimeTable());
    }
  }
}

function loadAllStatsCsvs() {
  resultsWrap.innerHTML = "";

  const loading = document.createElement("p");
  loading.className = "sc-results-message";
  loading.textContent = "Loading stats...";
  resultsWrap.appendChild(loading);

  const twitchStatsPromise = loadTwitchChannelStats();

Promise.all([
  loadCsv(CSV_URLS.races),
  loadCsv(CSV_URLS.freeForAll),
  loadCsv(CSV_URLS.database),
  loadCsv(CSV_URLS.gameLibrary)
]).then(([racesData, freeForAllData, databaseData, gameLibraryData]) => {
  racesRows = racesData;
  freeForAllRows = buildExpandedFreeForAllRows(freeForAllData);
  databaseRows = databaseData;
  gameLibraryRows = gameLibraryData;
  raceData = buildRaceDatabase(racesRows);
  resetDerivedCaches();

  buildInitialStatsCache();

  renderStatsPanel();

  preloadAllVideoDurations()
    .then(() => {
      buildPlaytimeStatsCache();
      refreshAfterPlaytimeLoaded();
    })
    .catch(err => {
      console.error("youtube duration preload failed:", err);
      playtimeStatsReady = true;
      refreshAfterPlaytimeLoaded();
    });

  twitchStatsPromise
    .then(() => {
      twitchStatsReady = true;

      if (activeStatsType === "crew") {
        renderStatsPanel();
      }
    })
    .catch(err => {
      console.error("Twitch stats load failed:", err);
      twitchStatsReady = true;

      if (activeStatsType === "crew") {
        renderStatsPanel();
      }
    });

}).catch(err => {
  console.error("Stats CSV load error:", err);

  resultsWrap.innerHTML = "";

  const errorMsg = document.createElement("p");
  errorMsg.className = "sc-results-message";
  errorMsg.textContent = "Could not load stats CSV data.";
  resultsWrap.appendChild(errorMsg);
});
  
}

loadAllStatsCsvs();
});



