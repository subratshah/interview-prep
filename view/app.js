// ── Question Registry ─────────────────────────────────────────
// Add new question sets by creating a data/xyz.js file that calls
// QuestionDB.register('name', [...]) and adding a <script> tag in index.template.html
// (then run `node scripts/compose-html.mjs` to refresh index.html).
window.QuestionDB = (function () {
  const _tables = {};
  return {
    register(name, questions) {
      _tables[name] = questions.map(q => ({ ...q, type: name }));
    },
    all() {
      return Object.values(_tables).flat();
    }
  };
})();

// ── Concept-note registry ─────────────────────────────────────
// data/notes.js calls NotesDB.register([...]) with one entry per Markdown file
// under data/notes/<topic>/<NN>-<id>.md: { id, topic, title, icon, file, related }.
// The files themselves are fetched lazily by loadNotes(); the registry only
// knows what exists and where.
window.NotesDB = (function () {
  const _notes = [];
  const _byId = new Map();
  return {
    register(arr) {
      (arr || []).forEach(n => {
        if (!n || !n.id || _byId.has(n.id)) return;
        const note = { ...n, related: Array.isArray(n.related) ? n.related.slice() : [] };
        _notes.push(note);
        _byId.set(note.id, note);
      });
    },
    all() {
      return _notes.slice();
    },
    byTopic(topic) {
      return _notes.filter(n => n.topic === topic);
    },
    get(id) {
      return _byId.get(id) || null;
    }
  };
})();

// ── Constants ──────────────────────────────────────────────
const VALID_TABS = ['data-structures', 'android', 'system-design', 'behavioral'];
const THEME_STORAGE_KEY = 'interview-theme';
const ZOOM_STORAGE_KEY = 'interview-ui-zoom';
const ZOOM_MIGRATION_KEY = 'interview-ui-zoom-v2';
const ROADMAP_STORAGE_KEY = 'interview-roadmap-mode';
const FOCUS_MODE_STORAGE_KEY = 'interview-focus-mode'; // '1' = sidebar + feed hidden
const LEARNING_MODE_STORAGE_KEY = 'interview-learning-mode'; // '1' Learn, '0' Quiz
// Set while a progress change has not yet reached the API (the PUT is pending or
// failed). Only then is localStorage an unsynced delta worth merging at boot —
// localStorage is always written first, so its mere presence proves nothing.
const PROGRESS_DIRTY_KEY = 'interview-progress-dirty';
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 2.5;
const ZOOM_STEP = 0.1;
const ZOOM_DEFAULT = 1;
const VALID_RATING_VALUES = new Set(['know', 'shaky', 'review']);
// Same-origin by derivation: the page's own server (`server/proxy-server.js`, any port,
// LAN IP or localhost) forwards `/api/*` to the progress API, so these fetches are never
// cross-origin and need no CORS grant. A hardcoded `localhost:1001` broke on any port
// override and for every non-host device; with no API answering (plain static server)
// each fetch fails and the existing localStorage fallback takes over unchanged.
const SERVER_API_BASE = window.location.origin;
const MEMORY_SLIDER_MIN = 0;
const MEMORY_SLIDER_MAX = 3;

// ── State ──────────────────────────────────────────────────
let questions = [];

const state = {
  activeTab: 'android',
  diffFilter: null,  // null | 'E' | 'M' | 'H' — null = show all difficulties
  statusFilter: null,    // null | 'star' | 'know' | 'shaky' | 'review' | 'unseen'
  tagFilters: [],        // array of strings — multiple tags can be selected (AND logic)
  /** Exactly one `{ type, section }` is visible in the feed at a time. */
  activeFeedSection: null, // null | { type: string, section: string }
  /** After sidebar picks a section, keep it even when filters hide all questions here (cleared on filter/search/tab changes). */
  feedSectionPinned: false,
  selectedId: null,
  cardRevealed: false,
  learningMode: true,
  theme: 'dark',         // resolved: 'light' | 'dark'
  uiZoom: ZOOM_DEFAULT,
  ratings: {},           // { [id]: 'know' | 'shaky' | 'review' }
  seen: new Set(),       // IDs of questions ever opened
  showRoadmap: false,    // roadmap mode: the detail pane shows the path (#detail-roadmap)
  notesSelected: false,  // the sidebar "📚 Notes" row is active: the feed lists state.activeTab's notes
  activeNoteId: null,    // the note shown whole in #detail-note (null → #detail-empty)
  history: [],           // array of question IDs visited
  historyIdx: -1,        // current position in history
};

// ── UI zoom ladder ────────────────────────────────────────────
// The size you see at browser zoom 100% is baked into the sheet
// (html { font-size: calc(18px * var(--z)) }), so this ladder only moves --z.
// There is deliberately no `zoom` property: measured on the as-shipped page,
// `zoom: 1.5` left a 1104px tall shell rendering 1655px tall inside the window
// while matchMedia still reported a 1535px viewport, so nothing could re-flow
// and the browser's own zoom could not be reset from the page.
// ⌘/Ctrl +−0 is therefore NOT intercepted — those belong to the browser, whose
// zoom re-flows the layout properly. The ladder answers to bare +/−/0.
function clampZoom(level) {
  if (!Number.isFinite(level)) return ZOOM_DEFAULT;
  const snapped = Math.round(level / ZOOM_STEP) * ZOOM_STEP;
  return Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, snapped)) * 100) / 100;
}

// theme-init.js sets --z before first paint; read it back so the two can never
// disagree, and so a stored legacy value cannot double-apply.
function readAppliedZoom() {
  return clampZoom(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')));
}

function applyZoom(level) {
  const zoom = clampZoom(level);
  state.uiZoom = zoom;
  document.documentElement.style.setProperty('--z', String(zoom));
  syncSidebarCollapse(); // the rem floors moved
  try {
    localStorage.setItem(ZOOM_STORAGE_KEY, String(zoom));
    localStorage.setItem(ZOOM_MIGRATION_KEY, '1');
  } catch (e) {}
}

function stepZoom(delta) {
  const current = state.uiZoom ?? ZOOM_DEFAULT;
  const next = clampZoom(current + delta * ZOOM_STEP);
  if (next === current) return;
  applyZoom(next);
}

function resetZoom() {
  applyZoom(ZOOM_DEFAULT);
}

function initZoom() {
  state.uiZoom = readAppliedZoom();
}

function handleZoomShortcut(e) {
  // Any modifier means it is the browser's key (⌘/Ctrl +−0, ⌥⌘…), so leave it
  // alone entirely: no preventDefault, no early return.
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  // The palette input is exempt from isShortcutSuppressedTarget (so its own
  // keys work), which used to let bare -, + and 0 zoom instead of typing —
  // "tech-12" could not be searched.
  if (cmdPaletteOpen) return false;
  if (isShortcutSuppressedTarget(e.target)) return false;

  const key = e.key;
  if (key === '=' || key === '+') {
    e.preventDefault();
    stepZoom(1);
    return true;
  }
  if (key === '-' || key === '_') {
    e.preventDefault();
    stepZoom(-1);
    return true;
  }
  if (key === '0') {
    e.preventDefault();
    resetZoom();
    return true;
  }
  return false;
}

// ── Theme ─────────────────────────────────────────────────────
function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch (e) {}
  return null;
}

function getResolvedTheme() {
  return getStoredTheme() || getSystemTheme();
}

function getMermaidTheme() {
  return getResolvedTheme() === 'light' ? 'light' : 'dark';
}

function applyTheme(theme, { persist = false } = {}) {
  const resolved = theme === 'light' || theme === 'dark' ? theme : getSystemTheme();
  state.theme = resolved;
  document.documentElement.dataset.theme = resolved;

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch (e) {}
  }

  // Mermaid is configured where its diagrams are drawn (see
  // runMermaidInContainer) so a theme switch takes effect on the next render
  // without this function having to know about it.

  syncThemeToggleUI();
}

/** Re-draw the pane so mermaid diagrams pick up the new theme. Notes have
 *  diagrams too, so this is not gated on a selected question; the note
 *  scroller keeps its position across the rebuild. */
function rerenderForTheme() {
  const noteBody = document.getElementById('note-body');
  const keep = noteBody ? noteBody.scrollTop : 0;
  renderMainPanel();
  if (noteBody && state.notesSelected) noteBody.scrollTop = keep;
}

function toggleTheme() {
  const current = getResolvedTheme();
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next, { persist: true });
  rerenderForTheme();
}

function syncThemeToggleUI() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) {
    return;
  }
  
  const isDark = getResolvedTheme() === 'dark';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  btn.setAttribute('aria-label', label);
  btn.title = label;
  // role="switch": "on" = dark, matching the `.active` knob position. The
  // markup's static aria-checked used to stay "true" in light theme.
  btn.classList.toggle('active', isDark);
  btn.setAttribute('aria-checked', String(isDark));
  const textElement = btn.querySelector('.minimal-text');
  if (textElement) textElement.textContent = isDark ? 'Dark' : 'Light';
}

function initTheme() {
  applyTheme(getResolvedTheme());

  const mq = window.matchMedia('(prefers-color-scheme: light)');
  mq.addEventListener('change', () => {
    if (getStoredTheme()) return;
    applyTheme(getSystemTheme());
    rerenderForTheme();
  });
}

// ── Persistence ─────────────────────────────────────────────
function loadRatings() {
  const local = readLocalRatings();
  if (local) state.ratings = local;
}

/** Raw localStorage ratings for the boot merge; null when absent/unreadable. */
function readLocalRatings() {
  try {
    const raw = localStorage.getItem('interview-ratings');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? sanitizeRatings(parsed) : null;
  } catch (e) {
    return null;
  }
}

/** Keep only `{ id: 'know' | 'shaky' | 'review' }` entries. */
function sanitizeRatings(obj) {
  const out = {};
  Object.keys(obj || {}).forEach(id => {
    if (VALID_RATING_VALUES.has(obj[id])) out[id] = obj[id];
  });
  return out;
}

/** Raw localStorage seen ids as a Set for the boot merge; null when absent. */
function readLocalSeen() {
  try {
    const raw = localStorage.getItem('interview-seen');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter(id => typeof id === 'string')) : null;
  } catch (e) {
    return null;
  }
}

function saveRatings() {
  try {
    localStorage.setItem('interview-ratings', JSON.stringify(state.ratings));
  } catch (e) {}
  scheduleProgressSync();
}

function loadSeen() {
  const local = readLocalSeen();
  if (local) state.seen = local;
}

function saveSeen() {
  try {
    localStorage.setItem('interview-seen', JSON.stringify([...state.seen]));
  } catch (e) {}
  scheduleProgressSync();
}

/** Write the current progress to localStorage (the offline copy). */
function writeLocalProgress() {
  try {
    localStorage.setItem('interview-ratings', JSON.stringify(state.ratings));
    localStorage.setItem('interview-seen', JSON.stringify([...state.seen]));
  } catch (e) {}
}

function setProgressDirty(dirty) {
  try {
    if (dirty) localStorage.setItem(PROGRESS_DIRTY_KEY, '1');
    else localStorage.removeItem(PROGRESS_DIRTY_KEY);
  } catch (e) {}
}

function isProgressDirty() {
  try {
    return localStorage.getItem(PROGRESS_DIRTY_KEY) === '1';
  } catch (e) {
    return false;
  }
}

// Mirror of the whole progress set to `PUT /api/progress`, fire-and-forget but
// coalesced and serialised: every PUT replaces the full set, so two in flight
// at once could land out of order and leave the older set on the server
// (setRating twice quickly, or saveRatings + saveSeen from one slider move).
let progressSyncTimer = null;
let progressSyncInFlight = false;
let progressSyncQueued = false;

const PROGRESS_SYNCED_KEY = 'interview-progress-synced';

let synced = readSynced() || { ratings: {}, seen: new Set() };

/** What changed going from `base` to the given ratings/seen. */
function progressDelta(base, ratings, seen) {
  const r = {};
  const s = {};
  for (const id of Object.keys(ratings)) if (base.ratings[id] !== ratings[id]) r[id] = ratings[id];
  for (const id of Object.keys(base.ratings)) if (!(id in ratings)) r[id] = null;
  for (const id of seen) if (!base.seen.has(id)) s[id] = true;
  for (const id of base.seen) if (!seen.has(id)) s[id] = false;
  return { ratings: r, seen: s };
}

function hasChanges(delta) {
  return Object.keys(delta.ratings).length > 0 || Object.keys(delta.seen).length > 0;
}

function markSynced(ratings, seen) {
  synced = { ratings: { ...ratings }, seen: new Set(seen) };
  writeSynced(synced);
}

function readSynced() {
  try {
    const raw = localStorage.getItem(PROGRESS_SYNCED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ratings: typeof parsed.ratings === 'object' && !Array.isArray(parsed.ratings) ? parsed.ratings : {},
      seen: Array.isArray(parsed.seen) ? new Set(parsed.seen.filter(id => typeof id === 'string')) : new Set(),
    };
  } catch (e) {
    return null;
  }
}

function writeSynced(s) {
  try {
    localStorage.setItem(PROGRESS_SYNCED_KEY, JSON.stringify({
      ratings: s.ratings,
      seen: Array.from(s.seen),
    }));
  } catch (e) {}
}

/** PATCH only the changed keys to the server. Null rating = delete, false seen = remove. */
async function patchProgressToServer({ ratings, seen }) {
  const response = await fetch(`${SERVER_API_BASE}/api/progress`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ratings, seen }),
  });
  if (!response.ok) throw new Error(`Server error: ${response.status}`);
}

function scheduleProgressSync() {
  setProgressDirty(true);
  if (progressSyncTimer !== null) return;
  progressSyncTimer = setTimeout(() => {
    progressSyncTimer = null;
    runProgressSync();
  }, 0);
}

function runProgressSync() {
  if (progressSyncInFlight) {
    progressSyncQueued = true;
    return;
  }
  progressSyncInFlight = true;
  const sent = { ratings: { ...state.ratings }, seen: new Set(state.seen) };
  const delta = progressDelta(synced, sent.ratings, sent.seen);
  (hasChanges(delta) ? patchProgressToServer(delta) : Promise.resolve())
    .then(() => {
      markSynced(sent.ratings, sent.seen);
      if (!progressSyncQueued) setProgressDirty(false);
    })
    .catch(() => {})
    .finally(() => {
      progressSyncInFlight = false;
      if (progressSyncQueued) {
        progressSyncQueued = false;
        runProgressSync();
      }
    });
}

/** Learn/Quiz is a UI mode, persisted like the theme and roadmap mode. */
function loadLearningMode() {
  try {
    state.learningMode = localStorage.getItem(LEARNING_MODE_STORAGE_KEY) !== '0';
  } catch (e) {
    state.learningMode = true;
  }
}

function saveLearningMode() {
  try {
    localStorage.setItem(LEARNING_MODE_STORAGE_KEY, state.learningMode ? '1' : '0');
  } catch (e) {}
}

/** Roadmap mode is a UI mode, so it persists like the theme and Learn/Quiz. */
function loadRoadmapMode() {
  try {
    state.showRoadmap = localStorage.getItem(ROADMAP_STORAGE_KEY) === '1';
  } catch (e) {
    state.showRoadmap = false;
  }
}

function saveRoadmapMode() {
  try {
    localStorage.setItem(ROADMAP_STORAGE_KEY, state.showRoadmap ? '1' : '0');
  } catch (e) {}
}

/**
 * One-time cleanup: card collapse state now follows Learn/Quiz mode and is
 * re-derived on every render, so the old per-question `notion-collapsed::`
 * keys are pure dead UI state. `interview-hidden` goes with them: no control
 * ever wrote it and nothing reads it any more (hiding was not a filter).
 */
function purgeCollapsedCardStorage() {
  try {
    const doomed = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('notion-collapsed::') || key === 'interview-hidden')) doomed.push(key);
    }
    doomed.forEach(key => localStorage.removeItem(key));
  } catch (e) {}
}

/**
 * Load progress from server, with localStorage fallback and one-time import.
 * Returns true if server was used successfully.
 *
 * When the dirty flag is set, a local change that never reached the API wins
 * over the server: we apply only the local delta (local vs persisted `synced`,
 * deletions included) on top of the server data, then PATCH that delta. With no
 * persisted snapshot we fall back to Object.assign({}, serverRatings,
 * localRatings) and a union of seen. The empty-server import path still works
 * and sets `synced` too.
 */
async function loadProgressWithServerFallback() {
  let server;
  try {
    server = await fetchProgressFromServer();
  } catch (err) {
    // Server unavailable – fallback handled by caller
    return false;
  }
  const { ratings: serverRatings, seen: serverSeen } = server;
  const localRatings = readLocalRatings();
  const localSeen = readLocalSeen();
  const localHasData = Boolean(
    (localRatings && Object.keys(localRatings).length) || (localSeen && localSeen.size)
  );
  const serverHasData = Object.keys(serverRatings).length > 0 || serverSeen.size > 0;

  if (!serverHasData) {
    // Server is empty: one-time wholesale import of whatever localStorage held.
    state.ratings = localHasData ? (localRatings || {}) : {};
    state.seen = localHasData ? (localSeen || new Set()) : new Set();
    if (localHasData && !(await importLocalStorageToServer())) {
      synced = { ratings: {}, seen: new Set() };
      scheduleProgressSync();
    } else {
      markSynced(state.ratings, state.seen);
      setProgressDirty(false);
    }
    writeLocalProgress();
    return true;
  }

  if (isProgressDirty()) {
    const delta = progressDelta(synced, localRatings || {}, localSeen || new Set());
    state.ratings = { ...serverRatings };
    state.seen = new Set(serverSeen);
    for (const [id, r] of Object.entries(delta.ratings)) {
      if (r === null) delete state.ratings[id]; else state.ratings[id] = r;
    }
    for (const [id, on] of Object.entries(delta.seen)) {
      if (on) state.seen.add(id); else state.seen.delete(id);
    }
    try {
      if (hasChanges(delta)) await patchProgressToServer(delta);
      markSynced(state.ratings, state.seen);
      setProgressDirty(false);
    } catch (e) {
      // Keep the merge on screen; the dirty flag and old snapshot make it retry.
    }
  } else {
    state.ratings = serverRatings;
    state.seen = serverSeen;
    markSynced(serverRatings, serverSeen);
  }
  writeLocalProgress();
  return true;
}

// ── Helpers ──────────────────────────────────────────────────
function getRating(id) {
  return state.ratings[id] || null;
}

/** Short phrase for Accessible Name / status text: the shared label for the same 4-level value. */
function memoryStatusPhraseForId(id) {
  if (!id) return '';
  return MEMORY_LABELS[detailMemorySliderValueForId(id)] || '';
}

/** `#detail-memory-range`: 0 unseen … 3 know (ordinal memory scale). */

function normalizeMemorySliderValue(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const v = Math.round(n);
  if (v < MEMORY_SLIDER_MIN || v > MEMORY_SLIDER_MAX) return null;
  return v;
}

/**
 * Slider 0–3 → sidebar `data-status` / filter values.
 * Unseen is expressed only via `state.seen`, not `state.ratings`.
 */
function getStatusFromSliderValue(rawValue) {
  const v = normalizeMemorySliderValue(rawValue);
  if (v === null) return null;
  const map = MEMORY_STATUS_BY_VALUE;
  return map[v] ?? null;
}

/**
 * Memory-only statuses → slider position. `star` and unknown → null (no slider notch).
 */
function getSliderValueFromStatus(status) {
  if (!status) return null;
  const map = MEMORY_VALUE_BY_STATUS;
  return map[status] ?? null;
}

/** Unseen: clear rating and remove from seen (filter + detail slider position 0). */
function applyUnseenMemoryState(id) {
  if (!id) return;
  delete state.ratings[id];
  state.seen.delete(id);
}

/**
 * Positions 1–3: set `state.ratings` and mark seen. Does nothing for unseen (use `applyUnseenMemoryState`).
 */
function applyRatedMemoryFromSliderValue(id, rawSliderValue) {
  if (!id) return;
  const v = normalizeMemorySliderValue(rawSliderValue);
  if (v === null || v === 0) return;
  const status = getStatusFromSliderValue(v);
  if (!status || status === 'unseen') return;
  state.ratings[id] = status;
  state.seen.add(id);
}

function getQuestionById(id) {
  return questions.find(q => q.id === id) || null;
}

/** Ordinal for secondary sort Easy → Medium → Hard (progressive warm-up within each tier). */
const DIFFICULTY_SORT_ORDER = { E: 0, M: 1, H: 2 };

// Shared, single-source labels/maps (extracted to kill duplication across renderers).
const DIFFICULTY_LABELS = { E: 'Easy', M: 'Medium', H: 'Hard' };
const MEMORY_STATUS_BY_VALUE = { 0: 'unseen', 1: 'review', 2: 'shaky', 3: 'know' };
const MEMORY_VALUE_BY_STATUS = { unseen: 0, review: 1, shaky: 2, know: 3 };
const MEMORY_LABELS = ['Unseen', 'Forgot', 'Shaky', 'Knew'];

/**
 * Primary: starred questions first within the compared set.
 * Secondary: difficulty E → M → H.
 * Tiebreak: question number then id for stable ordering.
 */
function compareQuestionsImportanceDifficulty(a, b) {
  const bs = Number(!!b.star);
  const as = Number(!!a.star);
  if (bs !== as) return bs - as;
  const da = DIFFICULTY_SORT_ORDER[a.difficulty] ?? 1;
  const db = DIFFICULTY_SORT_ORDER[b.difficulty] ?? 1;
  if (da !== db) return da - db;
  const na = typeof a.num === 'number' ? a.num : 0;
  const nb = typeof b.num === 'number' ? b.num : 0;
  if (na !== nb) return na - nb;
  return String(a.id).localeCompare(String(b.id));
}

function sortQuestionsByImportanceDifficulty(items) {
  return [...items].sort(compareQuestionsImportanceDifficulty);
}

function getFilteredQuestions() {
  return questions.filter(q => {
    // Browsing is always scoped to the active topic; facets narrow within it
    if (q.type !== state.activeTab) return false;
    if (state.diffFilter && q.difficulty !== state.diffFilter) return false;
    if (state.statusFilter) {
      if (state.statusFilter === 'star') {
        if (!q.star) return false;
      } else if (state.statusFilter === 'unseen') {
        if (state.seen.has(q.id)) return false;
      } else {
        if (getRating(q.id) !== state.statusFilter) return false;
      }
    }
    if (state.tagFilters.length > 0) {
      // AND logic: question must have ALL selected tags
      const questionTags = q.tags || [];
      if (!state.tagFilters.every(tag => questionTags.includes(tag))) return false;
    }
    return true;
  });
}

/**
 * Rank of a section inside its topic's roadmap band order (`data/roadmaps.js`).
 * Sections the roadmap does not know (or an empty registry) rank after the listed ones.
 */
function sectionRankFor(type) {
  const bands = typeof RoadmapDB !== 'undefined' ? RoadmapDB.getRoadmap(type) : [];
  const index = new Map(bands.map((band, i) => [band.milestone, i]));
  return section => (index.has(section) ? index.get(section) : index.size);
}

/** Stable sort of section groups by roadmap band order; topics keep their first-seen order. */
function sortGroupsByRoadmapOrder(groups) {
  const typeOf = g => g.type || (g.items[0] && g.items[0].type);
  const types = [];
  groups.forEach(g => { if (!types.includes(typeOf(g))) types.push(typeOf(g)); });
  const rank = {};
  types.forEach(t => { rank[t] = sectionRankFor(t); });
  return groups
    .map((g, i) => ({ g, i }))
    .sort((a, b) => types.indexOf(typeOf(a.g)) - types.indexOf(typeOf(b.g))
      || rank[typeOf(a.g)](a.g.section) - rank[typeOf(b.g)](b.g.section)
      || a.i - b.i)
    .map(x => x.g);
}

/** Group questions within the active topic tab in roadmap band order, unlisted sections in data order (sidebar). */
function groupBySection(tabQuestions) {
  const groups = {};
  const order = [];
  tabQuestions.forEach(q => {
    const key = q.section;
    if (!groups[key]) {
      groups[key] = { section: key, items: [] };
      order.push(key);
    }
    groups[key].items.push(q);
  });
  return sortGroupsByRoadmapOrder(order.map(key => groups[key]));
}

/** Preserve first-seen order; group key is topic + section (needed when search spans types). */
function groupByTopicSection(qs) {
  const groups = {};
  const order = [];
  qs.forEach(q => {
    const key = `${q.type}::${q.section}`;
    if (!groups[key]) {
      groups[key] = { type: q.type, section: q.section, items: [] };
      order.push(key);
    }
    groups[key].items.push(q);
  });
  return order.map(key => groups[key]);
}

function sortSectionGroups(groups) {
  return groups.map(({ type, section, items }) => ({
    type,
    section,
    items: sortQuestionsByImportanceDifficulty(items),
  }));
}

/** Get all unique tags for the current active tab, sorted alphabetically. */
function getAllTagsForCurrentTab() {
  const tabQs = questions.filter(q => q.type === state.activeTab);
  const tagSet = new Set();
  tabQs.forEach(q => (q.tags || []).forEach(t => tagSet.add(t)));
  return [...tagSet].sort((a, b) => a.localeCompare(b));
}

/** After filters, ensure `activeFeedSection` points at a section with visible questions. */
function syncActiveFeedSection(filteredQs) {
  const groups = sortSectionGroups(sortGroupsByRoadmapOrder(groupByTopicSection(filteredQs)));
  const cur = state.activeFeedSection;

  if (groups.length === 0) {
    state.activeFeedSection = null;
    state.feedSectionPinned = false;
    return;
  }

  if (cur && filteredQs.some(q => q.type === cur.type && q.section === cur.section)) return;

  state.feedSectionPinned = false;
  state.activeFeedSection = { type: groups[0].type, section: groups[0].section };
}

/** Questions visible in the feed (exactly one section). */
function getFeedQuestions() {
  if (!state.activeFeedSection) return [];
  const { type, section } = state.activeFeedSection;
  return getFilteredQuestions().filter(q => q.type === type && q.section === section);
}

function getSortedFeedQuestions() {
  return sortQuestionsByImportanceDifficulty(getFeedQuestions());
}

function clearFeedSectionPin() {
  state.feedSectionPinned = false;
}

// ── Sidebar: section rows + progress (targets #sb-list) ───────
function selectFeedSection(type, section) {
  clearNotesSelection();
  state.activeFeedSection = { type, section };
  state.feedSectionPinned = true;

  if (VALID_TABS.includes(type) && type !== state.activeTab) {
    state.activeTab = type;
    syncTopicTabsActive(type);
  }

  const ordered = getSortedFeedQuestions();
  if (!ordered.some(q => q.id === state.selectedId)) {
    state.selectedId = null;
    state.cardRevealed = false;
  }

  pushURLState();
  renderList();
  renderMainPanel();

  // A roadmap row *is* a section, so a sidebar click in roadmap mode keeps the
  // mode and jumps to that row — keyed by the (topic, section) pair because
  // section names repeat across topics.
  if (state.showRoadmap) roadmapShowRow(type, section);
}

function onSidebarSectionClick(section) {
  selectFeedSection(state.activeTab, section);
}

/** Hint under “Sections” when difficulty filter hides empty section rows. */
function ensureSidebarDiffHint() {
  const header = document.querySelector('.sidebar .sb-header');
  if (!header) return null;
  let el = document.getElementById('sb-diff-hint');
  if (!el) {
    el = document.createElement('p');
    el.id = 'sb-diff-hint';
    el.className = 'sb-diff-hint';
    header.appendChild(el);
  }
  return el;
}

function renderSidebar() {
  const root = document.getElementById('sb-list');
  if (!root) return;

  const tabQs = questions.filter(q => q.type === state.activeTab);
  root.innerHTML = '';

  const hintEl = ensureSidebarDiffHint();
  if (hintEl) {
    if (state.diffFilter) {
      const map = DIFFICULTY_LABELS;
      const diffLabel = map[state.diffFilter] || state.diffFilter;
      hintEl.textContent = `Sections with no ${diffLabel} questions are hidden. Counts and progress use only matching questions.`;
      hintEl.hidden = false;
    } else {
      hintEl.hidden = true;
      hintEl.textContent = '';
    }
  }

  root.dataset.diffFilter = state.diffFilter || '';

  if (tabQs.length === 0) {
    appendSidebarNotes(root);
    return;
  }

  const facetFilter = Boolean(state.diffFilter || state.tagFilters.length);
  const sidebarQs = facetFilter
    ? getFilteredQuestions().filter(q => q.type === state.activeTab)
    : tabQs;

  if (facetFilter && sidebarQs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sb-list-empty sb-list-empty--filtered';
    empty.setAttribute('role', 'status');
    const map = DIFFICULTY_LABELS;
    const diffLabel = map[state.diffFilter] || state.diffFilter;
    let msg;
    if (state.diffFilter && state.tagFilters.length) {
      msg = 'No questions in this topic match the difficulty and tag filters — every section is hidden.';
    } else if (state.diffFilter) {
      msg = `No ${diffLabel} questions in this topic — every section is hidden for this filter.`;
    } else {
      msg = 'No questions in this topic have all the selected tags — every section is hidden.';
    }
    empty.textContent = msg;
    root.appendChild(empty);
    appendSidebarNotes(root);
    return;
  }

  const groups = groupBySection(sidebarQs);
  const currentSection =
    !state.notesSelected && state.activeFeedSection && state.activeFeedSection.type === state.activeTab
      ? state.activeFeedSection.section
      : null;

  const frag = document.createDocumentFragment();
  for (const { section, items } of groups) {
    const total = items.length;
    const seenCount = items.filter(q => state.seen.has(q.id)).length;
    const pct = total ? Math.round((seenCount / total) * 100) : 0;

    const row = document.createElement('div');
    row.className = 'sb-item';
    row.dataset.section = section;
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    row.title = `Show questions in: ${section}`;
    const isCurrent = currentSection === section;
    if (isCurrent) {
      row.classList.add('sb-item-current');
      row.setAttribute('aria-current', 'true');
    } else {
      row.removeAttribute('aria-current');
    }

    row.innerHTML = `
      <div class="sb-item-row">
        <span class="sb-item-label">${escapeHtml(section)}</span>
        <span class="sb-item-count">${seenCount} / ${total}</span>
      </div>
      <div class="sb-progress" role="img" aria-label="${seenCount} of ${total} seen in this section">
        <div class="sb-progress-fill" style="width:${pct}%"></div>
      </div>
    `;

    row.addEventListener('click', () => onSidebarSectionClick(section));
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSidebarSectionClick(section);
      }
    });

    frag.appendChild(row);
  }

  root.appendChild(frag);
  appendSidebarNotes(root);
}

/**
 * The "📚 Notes" row: one section-like row under the question sections that
 * selects the notes section of the active topic (feed = one card per note).
 * Facets (difficulty / tags / memory) never touch it — a note has none of
 * those properties; only the ⭐ filter narrows it, to the notes starred in
 * the registry. Absent when the topic has no registered notes.
 */
function appendSidebarNotes(root) {
  const notes = NotesDB.byTopic(state.activeTab);
  if (!notes.length) return;
  const isCurrent = state.notesSelected;

  const row = document.createElement('div');
  row.className = 'sb-item sb-notes-row' + (isCurrent ? ' sb-item-current' : '');
  row.dataset.notes = state.activeTab;
  row.setAttribute('role', 'button');
  row.setAttribute('tabindex', '0');
  if (isCurrent) row.setAttribute('aria-current', 'true');
  row.title = 'Show concept notes';
  row.innerHTML = `
    <div class="sb-item-row">
      <span class="sb-item-label">📚 Notes</span>
      <span class="sb-item-count">${notesForFeed(state.activeTab).length}</span>
    </div>
  `;
  const open = () => selectNotesSection();
  row.addEventListener('click', open);
  row.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  });
  root.appendChild(row);
}

/** Initialize tag filter search in the sidebar (sits above Difficulty). */
function initTagFilterSearch() {
  const searchInput = document.getElementById('tag-search-input');
  const resultsContainer = document.getElementById('tag-search-results');
  const selectedContainer = document.getElementById('tag-filter-selected');
  const clearAllBtn = document.getElementById('tag-clear-all');
  if (!searchInput || !resultsContainer || !selectedContainer) return;

  // Render selected tags
  function renderSelectedTags() {
    selectedContainer.innerHTML = '';
    if (clearAllBtn) clearAllBtn.hidden = state.tagFilters.length === 0;

    if (state.tagFilters.length === 0) return;

    state.tagFilters.forEach(tag => {
      const chip = document.createElement('span');
      chip.className = 'tag-selected-chip';
      chip.innerHTML = `
        <span class="tag-selected-label">${escapeHtml(tag)}</span>
        <button type="button" class="tag-selected-remove" aria-label="Remove ${escapeHtml(tag)} filter">✕</button>
      `;
      chip.querySelector('.tag-selected-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTagFilter(tag);
      });
      selectedContainer.appendChild(chip);
    });
  }

  // Render search results
  function renderSearchResults(query) {
    const allTags = getAllTagsForCurrentTab();
    const filtered = allTags.filter(tag => 
      !state.tagFilters.includes(tag) && 
      tag.toLowerCase().includes(query.toLowerCase())
    );

    if (query === '' || filtered.length === 0) {
      resultsContainer.classList.add('hidden');
      return;
    }

    resultsContainer.innerHTML = '';
    filtered.forEach(tag => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-search-result';
      btn.textContent = tag;
      btn.setAttribute('role', 'option');
      btn.addEventListener('click', () => {
        toggleTagFilter(tag);
        searchInput.value = '';
        resultsContainer.classList.add('hidden');
        searchInput.focus();
      });
      resultsContainer.appendChild(btn);
    });
    resultsContainer.classList.remove('hidden');
  }

  // Initial render
  renderSelectedTags();

  // Search input events
  searchInput.addEventListener('input', (e) => {
    renderSearchResults(e.target.value);
  });

  searchInput.addEventListener('focus', () => {
    renderSearchResults(searchInput.value);
  });

  // Hide results when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tag-filter-section')) {
      resultsContainer.classList.add('hidden');
    }
  });

  // Prevent hiding when clicking inside search wrapper
  document.querySelector('.tag-search-wrapper')?.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Clear-all button removes every selected tag
  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      clearTagFilters();
      searchInput.value = '';
      resultsContainer.classList.add('hidden');
    });
  }

  // Expose render function for updates
  window.renderTagFilterUI = renderSelectedTags;
}

/** Toggle a tag in the multi-select tag filter. */
function toggleTagFilter(tag) {
  const idx = state.tagFilters.indexOf(tag);
  if (idx >= 0) {
    state.tagFilters.splice(idx, 1);
  } else {
    state.tagFilters.push(tag);
  }
  clearFeedSectionPin();
  
  // Re-render selected tags
  if (window.renderTagFilterUI) {
    window.renderTagFilterUI();
  }
  
  renderList();
  renderMainPanel();
}

/** Clear all tag filters. */
function clearTagFilters() {
  if (state.tagFilters.length > 0) {
    state.tagFilters = [];
    clearFeedSectionPin();
    if (window.renderTagFilterUI) {
      window.renderTagFilterUI();
    }
    renderList();
    renderMainPanel();
  }
}

/** Section badge in the detail header (#qv-section). */
function syncDetailSectionChip(q) {
  const chip = document.getElementById('qv-section');
  if (!chip || !q) return;
  chip.textContent = q.section;
  chip.hidden = false;
}

/** Single memory gem on feed question cards (bottom-right): the app-wide
 *  vocabulary — difficulty hue + memory alpha, the same `rm-diff-*` /
 *  `rm-mem-*` classes (and the same one source for the level) a roadmap cell
 *  uses, so the gem and the matrix can never read a rating differently. */
function memoryCardIndicatorMarkup(diffCode, memLevel, memLabel) {
  return `<div class="qcard-memory rm-diff-${diffCode} rm-mem-${memLevel}" role="img" aria-label="${escapeHtml(memLabel)}"></div>`;
}

/** `position` (1-based place in the feed list) adds a "Q<n>" chip; the palette omits it. */
function createFeedQuestionCard(q, position) {
  const memLabel = `Memory: ${memoryStatusPhraseForId(q.id)}`;

  const starBadge = q.star
    ? '<span class="qcard-star" aria-hidden="true">⭐</span>'
    : '';


  const tagStr = (q.tags || [])
    .map(t => `<span class="qcard-tag">${escapeHtml(t)}</span>`)
    .join('');

  const unseen = !state.seen.has(q.id);
  const card = document.createElement('div');
  card.className = 'qcard q-item'
    + (q.id === state.selectedId ? ' selected' : '')
    + (q.star ? ' starred' : '')
    + (unseen ? ' unseen' : '');
  card.dataset.id = q.id;

  card.innerHTML = `
    ${starBadge}
    ${memoryCardIndicatorMarkup(q.difficulty, detailMemorySliderValueForId(q.id), memLabel)}
    <div class="qcard-stripe ${q.difficulty}" aria-hidden="true"></div>
    <div class="qcard-body">
      <div class="qcard-title">${titleHtml(q.title)}</div>
      <div class="qcard-footer">
        ${position ? `<span class="qcard-note-chip qcard-pos" aria-label="Question ${position}">Q${position}</span>` : ""}
        <div class="qcard-tags">${tagStr || '<span class="qcard-tag-empty"></span>'}</div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => selectQuestion(q.id));
  return card;
}

// ── Main feed: question cards (targets #feed-list, .qcard) ─────
function renderList() {
  const list = document.getElementById('feed-list');

  // Roadmap mode belongs to the detail pane (see renderRoadmapPane), not here:
  // the feed always renders its own section whatever the pane next to it shows.
  // The early return that used to sit here handed this container to a milestone
  // list instead, and left the feed showing that list after the mode turned off.
  const filteredQs = getFilteredQuestions();
  syncActiveFeedSection(filteredQs);

  // Filter chip counts (current tab only; ignores active filters). The star
  // chip is the only `[data-status]` chip in the markup; memory is the slider.
  const allQ = questions.filter(q => q.type === state.activeTab);
  const starCount = document.querySelector('#importance-chips .chip[data-status="star"] .chip-count');
  if (starCount) starCount.textContent = `(${allQ.filter(q => q.star).length})`;
  for (const code of ['E', 'M', 'H']) {
    const countEl = document.querySelector(`#diff-chips .chip[data-diff="${code}"] .chip-count`);
    if (countEl) countEl.textContent = `(${allQ.filter(q => q.difficulty === code).length})`;
  }

  if (state.notesSelected && renderNoteFeed(list)) {
    renderSidebar();
    return;
  }

  const feedQs = getSortedFeedQuestions();

  const feedHd = document.querySelector('.feed-hd');
  const feedTitle = document.getElementById('feed-title');
  if (feedTitle) {
    // Remove category/section name display - user requested to keep only counts
    feedTitle.textContent = '';
  }

  let feedDiffBadge = document.getElementById('feed-diff-badge');
  if (!feedDiffBadge && feedTitle) {
    feedDiffBadge = document.createElement('span');
    feedDiffBadge.id = 'feed-diff-badge';
    feedDiffBadge.className = 'feed-diff-badge';
    feedTitle.after(feedDiffBadge);
  } else if (!feedDiffBadge && feedHd) {
    feedDiffBadge = document.createElement('span');
    feedDiffBadge.id = 'feed-diff-badge';
    feedDiffBadge.className = 'feed-diff-badge';
    feedHd.appendChild(feedDiffBadge);
  }
  if (feedDiffBadge) {
    if (state.diffFilter) {
      const map = DIFFICULTY_LABELS;
      feedDiffBadge.textContent = map[state.diffFilter] || state.diffFilter;
      feedDiffBadge.title = 'Difficulty filter: list and section counts use this level only.';
      feedDiffBadge.hidden = false;
    } else {
      feedDiffBadge.hidden = true;
      feedDiffBadge.textContent = '';
    }
  }

  const feedEl = document.querySelector('.feed');
  if (feedEl) feedEl.classList.toggle('feed--diff-filtered', Boolean(state.diffFilter));

  // Update feed counts - total on left, important on right
  const feedCountTotal = document.getElementById('feed-count-total');
  const feedCountImportant = document.getElementById('feed-count-important');
  
  if (feedCountTotal) {
    const starredCount = feedQs.filter(q => q.star).length;
    const totalText = `${feedQs.length} ${feedQs.length === 1 ? 'question' : 'questions'}`;
    
    // Always show total on the left
    feedCountTotal.textContent = totalText;
    
    // Show important count on the right only if there are starred questions
    if (feedCountImportant) {
      if (starredCount > 0) {
        feedCountImportant.textContent = `${starredCount} important`;
        feedCountImportant.style.display = '';
      } else {
        feedCountImportant.style.display = 'none';
      }
    }
  }

  if (!list) {
    renderSidebar();
    return;
  }

  list.innerHTML = '';

  if (feedQs.length === 0) {
    const div = document.createElement('div');
    div.className = 'empty-list';
    div.id = 'empty-list-msg';
    if (questions.length === 0) {
      div.textContent = 'No questions loaded.';
    } else if (filteredQs.length === 0) {
      div.textContent = 'No questions match your filters.';
    } else if (state.diffFilter) {
      const map = DIFFICULTY_LABELS;
      div.textContent = `No ${map[state.diffFilter] || state.diffFilter} questions in this section for your current filters. Try another section or clear filters.`;
    } else {
      div.textContent = 'No questions in this section match your filters.';
    }
    list.appendChild(div);
    renderSidebar();
    return;
  }

  feedQs.forEach((q, i) => list.appendChild(createFeedQuestionCard(q, i + 1)));

  renderSidebar();
}

// ── Detail panel: Notion blocks ─────────────────────────────────
// Card metadata per topic: key → icon + label. Every key a topic's data can
// fill must be listed here: collectDetailValues reads only these keys, so a
// field missing from the list is neither rendered nor searchable.
const SD_SECTIONS = [
  // Fallback card for a `scope` blob with no assumptions marker (see
  // splitScopeSection); every blob carries a marker today.
  { key: 'scope',       icon: '🎯', label: 'Clarifying Questions & Scope' },
  // Virtual split of `scope` (see splitScopeSection).
  { key: 'scope-q',     icon: '❓', label: 'Clarifying Questions' },
  { key: 'scope-a',     icon: '❗', label: 'Assumptions' },
  { key: 'functional',  icon: '⚙️', label: 'Functional Requirements' },
  { key: 'nfr',         icon: '📊', label: 'Non-Functional Requirements' },
  { key: 'capacity',    icon: '📈', label: 'Capacity Estimation' },
  { key: 'entities',    icon: '🧩', label: 'Core Entities' },
  { key: 'api',         icon: '🔌', label: 'API / System Interface' },
  { key: 'architecture', icon: '🏗️', label: 'High-Level Design' },
  // Virtual split of `deepDives` (see splitDeepDives): one card per dive,
  // keyed `deepDive-N` and labelled by the dive's question.
  { key: 'deepDives',   icon: '🔬', label: 'Deep Dives' },
  { key: 'pitfalls',    icon: '🚩', label: 'Common Pitfalls' },
];

const BEHAVIORAL_SECTIONS = [
  { key: 'listenFor', icon: '👂', label: 'What to listen for' },
  { key: 'starGuide', icon: '⭐', label: 'STAR hint' },
  { key: 'redFlags',  icon: '🚩', label: 'Red flags' },
];

// Technical (android / data-structures): structured fields with `answer` fallback.
// `fallback` names the documented legacy field (`expectedAnswer`).
const TECH_SECTIONS = [
  { key: 'answer',     icon: '💡', label: 'Expected Answer', fallback: 'expectedAnswer' },
  { key: 'keyPoints',  icon: '🔑', label: 'Key Points' },
  { key: 'complexity', icon: '⏱️', label: 'Complexity' },
  { key: 'followUp',   icon: '🧵', label: 'Follow-ups' },
  { key: 'redFlags',   icon: '🚩', label: 'Red Flags' },
];

// ── Detail layout ──────────────────────────────────────────────
// The row structure of the detail pane is declared, not inferred from the
// section order above. Four row forms:
//   { cols: [a, b] } — two cards sharing one row; when the question has only
//                      one of the two fields it becomes a single-card row,
//                      and consecutive ones pack into a band (buildDetailRows);
//   { half: key }    — one card in one column, the other stays empty;
//   { full: key }    — a spanning card;
//   { pack: key }    — one card that JOINS packing: consecutive packable rows
//                      (this form or a one-card `cols` resolution) collapse
//                      into one band stacked column-first; alone it stays a
//                      plain half card.
// Safety rule: a section key present in the question data but missing from
// the topic's layout still renders, appended as its own full-width row (see
// buildDetailRows). Silently dropping content was the original clipping bug.
const DETAIL_LAYOUT = {
  // Hello Interview delivery order. `{ stage, minutes }` is a fifth row form: a
  // full-width, non-sticky divider, emitted only when a card follows it before
  // the next stage. `deepDive-*` expands to one full card per dive.
  'system-design': [
    { stage: 'Requirements', minutes: 5 },
    { full: 'scope' }, // only when the blob has no assumptions marker
    { cols: ['scope-q', 'scope-a'] },
    { cols: ['functional', 'nfr'] },
    { half: 'capacity' },
    { stage: 'Setup', minutes: 7 },
    { cols: ['entities', 'api'] },
    { stage: 'High-Level Design', minutes: 15 },
    { full: 'architecture' },
    { stage: 'Deep Dives', minutes: 10 },
    { full: 'deepDive-*' },
    { full: 'pitfalls' },
  ],
  android: [
    { full: 'answer' },
    { full: 'keyPoints' },
    { cols: ['followUp', 'redFlags'] },
  ],
  'data-structures': [
    { full: 'answer' },
    { full: 'keyPoints' },
    { full: 'complexity' },
    { cols: ['followUp', 'redFlags'] },
  ],
  behavioral: [
    { cols: ['listenFor', 'starGuide'] },
    { full: 'redFlags' },
  ],
};

/**
 * Remove redundant titles from markdown content that duplicate section headers.
 * For example: "**Questions to ask the interviewer:**" when the UI already shows
 * a "Clarifying Questions" section header.
 */
function cleanRedundantTitles(markdown) {
  if (!markdown) return markdown;

  // Remove "**Questions to ask the interviewer:**" and variations
  // Case insensitive, allows for flexible spacing and punctuation
  const questionsToAskPattern = /\*\*\s*[Qq]uestions\s+to\s+ask\s+the\s+interviewer\s*[:\-]?\s*\*\*/g;
  markdown = markdown.replace(questionsToAskPattern, '');

  // Remove "**Key design decisions:**" and variations
  const keyDesignDecisionsPattern = /\*\*\s*[Kk]ey\s+[Dd]esign\s+[Dd]ecisions\s*[:\-]?\s*\*\*/g;
  markdown = markdown.replace(keyDesignDecisionsPattern, '');

  // Remove extra newlines that might result from the removal
  // Replace multiple consecutive newlines with double newlines (max one blank line)
  markdown = markdown.replace(/\n{3,}/g, '\n\n');

  return markdown.trim();
}

// Types without an entry read TECH_SECTIONS and the android layout.
const DETAIL_SECTIONS_BY_TYPE = {
  'system-design': SD_SECTIONS,
  behavioral: BEHAVIORAL_SECTIONS,
  android: TECH_SECTIONS,
  'data-structures': TECH_SECTIONS,
};

function detailSectionsFor(type) {
  return DETAIL_SECTIONS_BY_TYPE[type] || TECH_SECTIONS;
}

function detailLayoutFor(type) {
  return DETAIL_LAYOUT[type] || DETAIL_LAYOUT.android;
}

// `deepDives` is one markdown blob: `### N) question` per dive, each holding
// `#### Bad|Good|Great: name` tiers and an optional `**Verdict:**` tail.
// Splits into virtual cards `deepDive-1…N`; the title rides in `deepDiveTitles`.
function splitDeepDives(md) {
  const out = [];
  String(md).split(/^###\s+/m).slice(1).forEach(part => {
    const nl = part.indexOf('\n');
    const title = (nl < 0 ? part : part.slice(0, nl)).trim();
    const body = nl < 0 ? '' : part.slice(nl + 1).trim();
    if (title) out.push({ title, body });
  });
  return out;
}

const DEEP_DIVE_TIER = /^####\s*(Bad|Good|Great)\s*:\s*(.*)$/i;

/** Dive markdown → HTML: preamble, `.dd-tiers` grid, then the verdict tail. */
function renderDeepDive(md) {
  const lines = String(md).split('\n');
  const pre = [];
  const tiers = [];
  const tail = [];
  let cur = null;
  let inTail = false;
  lines.forEach(line => {
    const m = line.match(DEEP_DIVE_TIER);
    if (m) {
      cur = { kind: m[1].toLowerCase(), name: m[2].trim(), body: [] };
      tiers.push(cur);
      inTail = false;
    } else if (cur && /^\*\*\s*Verdict/i.test(line.trim())) {
      inTail = true;
      tail.push(line);
    } else if (inTail) {
      tail.push(line);
    } else if (cur) {
      cur.body.push(line);
    } else {
      pre.push(line);
    }
  });
  if (!tiers.length) return renderMarkdown(cleanRedundantTitles(md));
  const labels = { bad: 'Bad', good: 'Good', great: 'Great' };
  const grid = tiers.map(t => `<section class="dd-tier dd-tier--${t.kind}">`
    + `<div class="dd-tier-head"><span class="dd-tier-kind">${labels[t.kind]}</span>`
    + `<span class="dd-tier-name">${escapeHtml(t.name)}</span></div>`
    + `<div class="dd-tier-body">${renderMarkdown(t.body.join('\n').trim())}</div></section>`).join('');
  const preHtml = pre.join('\n').trim() ? renderMarkdown(pre.join('\n').trim()) : '';
  const tailHtml = tail.join('\n').trim()
    ? `<div class="dd-verdict">${renderMarkdown(tail.join('\n').trim())}</div>` : '';
  return `${preHtml}<div class="dd-tiers" style="--dd-cols:${tiers.length}">${grid}</div>${tailHtml}`;
}

function detailSectionMeta(type, key) {
  if (/^deepDive-\d+$/.test(key)) return { key, icon: '🔬', label: 'Deep Dive' };
  return detailSectionsFor(type).find(sec => sec.key === key)
    || { key, icon: '📄', label: key };
}

// `scope` is one markdown blob carrying two cards. The assumptions heading
// text varies (**Assumptions**, **Declared Assumptions**, ±trailing colon) and
// it may sit inline with its first bullet (sd-86 … sd-97), so match the bold
// marker anywhere in the blob, not only as a whole line. The leading
// `**Clarifying questions:**` line stays in the questions card untouched. Only
// a blob with no marker at all falls back to the single `scope` card.
const SCOPE_ASSUMPTIONS_HEADING = /\*\*\s*(?:Declared\s+)?Assumptions?\s*:?\s*\*\*/i;

function splitScopeSection(scope) {
  const raw = String(scope);
  const match = raw.match(SCOPE_ASSUMPTIONS_HEADING);
  if (!match) return { scope: raw };
  const questionsPart = raw.slice(0, match.index).trim();
  // Everything after the marker: its trailing text on that line plus all
  // following lines — the marker itself is stripped, both halves trimmed.
  const assumptionsPart = raw.slice(match.index + match[0].length).trim();
  const out = {};
  if (questionsPart) out['scope-q'] = questionsPart;
  if (assumptionsPart) out['scope-a'] = assumptionsPart;
  return out;
}

/** key → markdown, for every detail card this question actually fills. */
function collectDetailValues(q) {
  const values = {};
  const isBehavioral = q.type === 'behavioral';
  const parsed = isBehavioral ? parseBehavioralContent(q.answer || q.expectedAnswer || '') : null;
  detailSectionsFor(q.type).forEach(sec => {
    if (sec.key === 'scope') return; // split below
    let raw;
    if (isBehavioral) {
      raw = q[sec.key] !== undefined ? q[sec.key] : parsed[sec.key];
    } else {
      raw = q[sec.key] !== undefined ? q[sec.key] : (sec.fallback ? q[sec.fallback] : undefined);
    }
    if (raw) values[sec.key] = String(raw);
  });
  if (q.type === 'system-design' && q.scope) {
    Object.assign(values, splitScopeSection(q.scope));
  }
  if (q.type === 'system-design' && values.deepDives) {
    // Virtual cards keep the dive's `### title` line so the card header and the
    // palette index (cmdCleanBodyText over values) both see it.
    splitDeepDives(values.deepDives).forEach((dive, i) => {
      values[`deepDive-${i + 1}`] = `### ${dive.title}\n${dive.body}`;
    });
    delete values.deepDives;
  }
  return values;
}

/**
 * Build one answer-section card from its markdown. Returns the block plus the
 * body element so the caller can attach it where it belongs (a plain grid row
 * or a `.db-band`) and only then run mermaid — which needs the node connected.
 * Collapsing follows Learn/Quiz mode and is re-derived on every render — no
 * stored card state is consulted (see purgeCollapsedCardStorage).
 */
function createDetailCard(q, values, key, width, rowStart) {
  let raw = values[key];
  const sec = Object.assign({}, detailSectionMeta(q.type, key));
  const isDive = /^deepDive-\d+$/.test(key);
  if (isDive) {
    const nl = raw.indexOf('\n');
    sec.label = raw.slice(0, nl).replace(/^###\s+/, '');
    raw = raw.slice(nl + 1);
  }
  const cleanedRaw = cleanRedundantTitles(raw);
  const isCollapsed = !state.learningMode;

  const block = document.createElement('div');
  block.className = `notion-block ${width}`
    + (rowStart ? ' db-row-start' : '')
    + (isCollapsed ? ' collapsed' : '');
  block.dataset.notionKey = key;

  const head = document.createElement('button');
  head.type = 'button';
  head.className = 'notion-block-header';
  head.setAttribute('aria-expanded', (!isCollapsed).toString());
  const chevronIcon = isCollapsed ? '▶' : '▼';
  head.innerHTML = `<span class="notion-chevron">${chevronIcon}</span><span class="notion-icon">${sec.icon}</span><span class="notion-label">${escapeHtml(sec.label)}</span>`;

  const body = document.createElement('div');
  body.className = 'notion-block-body' + (isCollapsed ? ' collapsed' : '');
  body.hidden = isCollapsed;
  const hldSplit = key === 'architecture' && q.type === 'system-design'
    ? cleanedRaw.split(/^###\s+Final design\s*$/im) : null;
  if (isDive) {
    body.innerHTML = renderDeepDive(cleanedRaw);
  } else if (hldSplit && hldSplit.length === 2 && hldSplit[0].trim()) {
    // High-Level Design: steps left, `### Final design` diagram right (stacked
    // below the container query in style.css). No Final design → plain card.
    body.innerHTML = `<div class="hld-cols"><div class="hld-steps">${renderMarkdown(hldSplit[0].trim())}</div>`
      + `<div class="hld-diagram"><h3>Final design</h3>${renderMarkdown(hldSplit[1].trim())}</div></div>`;
  } else if (key === 'api') {
    body.innerHTML = renderMarkdown(expandApiBodies(cleanedRaw), 'api');
  } else if (key === 'entities' && q.type === 'system-design') {
    body.innerHTML = renderMarkdown(entitiesToKotlin(cleanedRaw));
  } else {
    body.innerHTML = renderMarkdown(cleanedRaw);
  }

  wireCardToggle(block, head, body);

  block.appendChild(head);
  block.appendChild(body);
  return { block, body };
}

/** Header click flips one card open/closed: class, `hidden`, aria and chevron. */
function wireCardToggle(block, head, body) {
  head.addEventListener('click', () => {
    const collapsed = !block.classList.contains('collapsed');
    block.classList.toggle('collapsed', collapsed);
    head.setAttribute('aria-expanded', (!collapsed).toString());
    body.classList.toggle('collapsed', collapsed);
    body.hidden = collapsed;
    const chevron = head.querySelector('.notion-chevron');
    if (chevron) chevron.textContent = collapsed ? '▶' : '▼';
  });
}

/**
 * Flatten the declared layout into the ordered row list for this question.
 * Two entry shapes come out. A single card is { key, width, rowStart }: width
 * is 'db-half' (one column, what the row's `cols`/`half` form produces) or
 * 'db-full' (spanning), and rowStart marks the FIRST card of every visual row
 * — T1's two-column CSS anchors .db-row-start back to column 1, so the next
 * declared row starts a new grid row instead of auto-flow pulling it into the
 * hole the previous row left. A packed run is { band: [key, …], width:
 * 'db-band', rowStart: true }.
 *
 * Packing rule: a `cols` row resolves against the fields the question
 * actually has, so an optional absent partner (complexity on every android
 * question, followUp on some) leaves one card and a hole; a declared
 * `{ pack }` row is a single card that opts into the same treatment. Two or
 * more CONSECUTIVE such one-card rows collapse into one band: a single grid
 * item whose cards fill an inner first column top-to-bottom (declaration
 * order preserved) and overflow into the inner second column — lone cards
 * stack beside each other instead of each owning a hole-ridden row.
 * Deliberately excluded: a lone `{ half }` row is a chosen single column, not
 * a packing candidate (it breaks a run and keeps its hole); `{ full }` rows
 * and the safety-pass rows are the declared wide cards and keep their own
 * spanning row; a `cols` row that resolves to two cards still pairs
 * half/half as before; a run of exactly one stays a plain half row (nothing
 * to pack). Rows whose keys are all absent emit nothing and do not break a
 * run either — they render nowhere, so the surviving cards stay consecutive.
 */
function buildDetailRows(q, values) {
  const layout = detailLayoutFor(q.type);
  const has = key => values[key] !== undefined && values[key] !== '';
  const referenced = new Set(['deepDives']);
  layout.forEach(row => {
    if (row.stage) return;
    if (row.cols) row.cols.forEach(k => referenced.add(k));
    else referenced.add(row.half || row.full || row.pack);
  });

  const rows = [];
  // A `{ stage }` divider waits in `pendingStage` until a card of its stage
  // appears (touchStage), so a stage with no cards renders nothing.
  let pendingStage = null;
  const touchStage = () => {
    if (pendingStage) rows.push({ stage: pendingStage.stage, minutes: pendingStage.minutes, num: pendingStage.num });
    pendingStage = null;
  };
  let stageNum = 0;
  let run = [];
  const flushRun = () => {
    if (run.length > 1) {
      rows.push({ band: run.slice(), width: 'db-band', rowStart: true });
    } else if (run.length === 1) {
      rows.push({ key: run[0], width: 'db-half', rowStart: true });
    }
    run = [];
  };
  layout.forEach(row => {
    if (row.stage) {
      flushRun();
      pendingStage = { stage: row.stage, minutes: row.minutes, num: ++stageNum };
      return;
    }
    if (row.cols) {
      const present = row.cols.filter(key => has(key));
      if (!present.length) return;
      touchStage();
      if (present.length === 1) {
        run.push(present[0]);
        return;
      }
      flushRun();
      present.forEach((key, i) => {
        rows.push({ key, width: 'db-half', rowStart: i === 0 });
      });
      return;
    }
    if (row.pack && has(row.pack)) {
      touchStage();
      run.push(row.pack);
      return;
    }
    if (row.half && has(row.half)) {
      touchStage();
      flushRun();
      rows.push({ key: row.half, width: 'db-half', rowStart: true });
    } else if (row.full && row.full.endsWith('-*')) {
      const prefix = row.full.slice(0, -1);
      Object.keys(values).filter(k => k.startsWith(prefix)).forEach(key => {
        touchStage();
        flushRun();
        rows.push({ key, width: 'db-full', rowStart: true });
      });
    } else if (row.full && has(row.full)) {
      touchStage();
      flushRun();
      rows.push({ key: row.full, width: 'db-full', rowStart: true });
    }
  });
  flushRun();

  // Safety rule (see DETAIL_LAYOUT): data keys the layout never mentions still
  // render, appended as their own full-width row. This is also how the no-
  // marker `scope` fallback card (splitScopeSection) reaches the screen.
  detailSectionsFor(q.type).forEach(sec => {
    if (!referenced.has(sec.key) && has(sec.key)) {
      rows.push({ key: sec.key, width: 'db-full', rowStart: true });
    }
  });
  return rows;
}

// Parse behavioral question content into sections (fallback when structured fields are absent)
function parseBehavioralContent(content) {
  const sections = {
    listenFor: '',
    starGuide: '',
    redFlags: ''
  };
  
  // Split content by bold headers
  const parts = content.split(/\*\*([^*]+?):\*\*/);
  let currentSection = null;
  
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    
    if (part === 'What to listen for') {
      currentSection = 'listenFor';
    } else if (part === 'STAR hint') {
      currentSection = 'starGuide';  
    } else if (part === 'Red flags') {
      currentSection = 'redFlags';
    } else if (currentSection && part) {
      sections[currentSection] += part + '\n';
    }
  }
  
  // Clean up content
  Object.keys(sections).forEach(key => {
    sections[key] = sections[key].trim();
  });
  
  return sections;
}

const TOPIC_LABELS = {
  android: 'Android',
  behavioral: 'Behaviour',
  'data-structures': 'Data Structures',
  'system-design': 'System Design',
};

let mermaidRenderSeq = 0;

function runMermaidInContainer(container) {
  if (typeof mermaid === 'undefined' || !container) return;
  const blocks = container.querySelectorAll('pre code.language-mermaid');
  if (!blocks.length) return;
  // Mermaid lays its labels out in px of its own, so it gets the live root font
  // size: a diagram then matches the type scale around it at the current zoom
  // ladder instead of staying at its 16px default.
  mermaid.initialize({
    startOnLoad: false,
    theme: getMermaidTheme(),
    themeVariables: { fontSize: getComputedStyle(document.documentElement).fontSize }
  });
  blocks.forEach(async block => {
    const source = block.textContent.trim();
    const wrap = document.createElement('div');
    wrap.className = 'mermaid-container';
    // Click / Enter / Space opens the diagram modal (see initializeDiagramModal).
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('aria-label', 'Enlarge diagram');
    block.parentElement.replaceWith(wrap);
    try {
      // A process-wide counter: a band or a note renders several containers in
      // the same millisecond, and `Date.now() + index-in-container` handed
      // them the same id, so concurrent renders clobbered each other.
      const id = `mermaid-${++mermaidRenderSeq}`;
      const { svg } = await mermaid.render(id, source);
      wrap.innerHTML = svg;
    } catch (e) {
      wrap.innerHTML = `<pre class="mermaid-error">${escapeHtml(source)}</pre>`;
    }
  });
}

// ── Diagram modal (click-to-enlarge) ───────────────────────────
// Body-level markup (#diagram-modal, #diagram-modal-title,
// #diagram-modal-viewport, #diagram-modal-close, [data-diagram-close]) is
// authored in components/diagram-modal.html. Every lookup here is guarded, so
// a page without that markup just keeps inline diagrams.
let diagramModalOpener = null;

function openDiagramModal(source) {
  const modal = document.getElementById('diagram-modal');
  const viewport = document.getElementById('diagram-modal-viewport');
  if (!modal || !viewport || !source) return;
  const svg = source.querySelector('svg');
  if (!svg) return;

  const titleEl = document.getElementById('diagram-modal-title');
  if (titleEl) {
    const block = source.closest('.notion-block');
    const label = block ? block.querySelector('.notion-label') : null;
    titleEl.textContent = label ? label.textContent : 'Diagram';
  }

  viewport.innerHTML = '';
  viewport.appendChild(svg.cloneNode(true));
  diagramModalOpener = source;
  modal.hidden = false;
  const closeBtn = document.getElementById('diagram-modal-close');
  if (closeBtn) closeBtn.focus();
}

function closeDiagramModal() {
  const modal = document.getElementById('diagram-modal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  const viewport = document.getElementById('diagram-modal-viewport');
  if (viewport) viewport.innerHTML = '';
  const opener = diagramModalOpener;
  diagramModalOpener = null;
  if (opener && document.contains(opener) && typeof opener.focus === 'function') {
    opener.focus();
  }
}

function initializeDiagramModal() {
  // The question body and the concept-note view both host diagrams.
  ['detail-body', 'detail-note'].forEach(hostId => {
    const detailBody = document.getElementById(hostId);
    if (detailBody) {
      detailBody.addEventListener('click', e => {
        const source = typeof e.target.closest === 'function'
          ? e.target.closest('.mermaid-container')
          : null;
        if (source && detailBody.contains(source)) openDiagramModal(source);
      });
      detailBody.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const focused = e.target;
        if (!focused || !focused.classList || !focused.classList.contains('mermaid-container')) return;
        if (!detailBody.contains(focused)) return;
        // Keep Space from also firing the global reveal shortcut / scrolling.
        e.preventDefault();
        e.stopPropagation();
        openDiagramModal(focused);
      });
    }
  });

  // Document-level delegation so the wiring survives late markup: the close
  // button and the backdrop both carry [data-diagram-close].
  document.addEventListener('click', e => {
    const modal = document.getElementById('diagram-modal');
    if (!modal || modal.hidden) return;
    const closer = typeof e.target.closest === 'function'
      ? e.target.closest('[data-diagram-close]')
      : null;
    if (closer && modal.contains(closer)) closeDiagramModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const modal = document.getElementById('diagram-modal');
    if (!modal || modal.hidden) return;
    e.preventDefault();
    closeDiagramModal();
  });
}

// ── Concept notes ──────────────────────────────────────────────
// Markdown files under data/notes/<topic>/<NN>-<id>.md, registered in
// data/notes.js. One H1 title (+ an optional italic summary line), then one
// H2 per section; a section may open with `<!-- related: sd-45, sd-54 -->`
// for its own related question ids.
// The sidebar "📚 Notes" row sets state.notesSelected: the feed then lists one
// card per note of the active topic, and state.activeNoteId (when set) shows
// that whole note in #detail-note — one always-expanded card per H2.
// selectQuestion, onTopicChange and selectFeedSection all clear it.
const notesCache = new Map();        // note id → { status: 'ok' | 'error', summary, sections }
let notesLoaded = false;
let notesLoadPromise = Promise.resolve();
let noteLinksByQuestion = new Map(); // question id → [{ note, sectionIdx }] (one per note)
let cmdNoteSections = [];            // palette index: { note, section, text, lower }

const NOTE_RELATED_RE = /^<!--\s*related:\s*([\s\S]*?)\s*-->\s*$/i;

function parseIdList(raw) {
  return String(raw || '').split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
}

/** Split `md` on lines matching `re`, ignoring lines inside ``` / ~~~ fences. */
function splitMarkdownOnHeading(md, re) {
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
  const lead = [];
  const parts = [];
  let current = null;
  let fence = null;
  lines.forEach(line => {
    const f = /^\s*(```|~~~)/.exec(line);
    if (f) {
      if (!fence) fence = f[1];
      else if (f[1] === fence) fence = null;
    }
    const m = !fence && !f ? re.exec(line) : null;
    if (m) {
      current = { heading: m[1].trim(), lines: [] };
      parts.push(current);
      return;
    }
    (current ? current.lines : lead).push(line);
  });
  return { lead: lead.join('\n'), parts };
}

/** Markdown text → { summary, sections: [{ idx, title, md, related[] }] }. */
function parseNoteMarkdown(text) {
  const { lead, parts } = splitMarkdownOnHeading(text, /^##\s+(.+?)\s*#*\s*$/);
  // Summary: the first paragraph after the H1 (the italic line, by convention).
  const para = lead.replace(/^\s*#\s+.*$/m, '').trim().split(/\n\s*\n/)[0] || '';
  const summary = para.replace(/\s+/g, ' ').trim().replace(/^[*_]+|[*_]+$/g, '').trim();
  const sections = parts.map((part, idx) => {
    const lines = part.lines.slice();
    let related = [];
    const first = lines.findIndex(l => l.trim() !== '');
    if (first !== -1) {
      const m = NOTE_RELATED_RE.exec(lines[first].trim());
      if (m) {
        related = parseIdList(m[1]);
        lines.splice(first, 1);
      }
    }
    return { idx, title: part.heading, md: lines.join('\n').trim(), related };
  });
  return { summary, sections };
}

/** Fetch every registered note file in parallel; a failure only marks that note. */
function loadNotes() {
  const notes = NotesDB.all();
  return Promise.allSettled(notes.map(note =>
    fetch(note.file, { cache: 'no-cache' }).then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    })
  )).then(results => {
    results.forEach((r, i) => {
      const note = notes[i];
      const parsed = r.status === 'fulfilled' ? parseNoteMarkdown(r.value) : { summary: '', sections: [] };
      notesCache.set(note.id, parsed.sections.length
        ? { status: 'ok', summary: parsed.summary, sections: parsed.sections }
        : { status: 'error', summary: '', sections: [] });
    });
    notesLoaded = true;
    buildNoteIndexes();
  });
}

/**
 * A note's effective related ids: the registry list, then every section's
 * `<!-- related: -->` ids, deduped in first-seen order.
 */
function noteRelatedIds(note) {
  const seen = new Set();
  const out = [];
  const add = id => { if (!seen.has(id)) { seen.add(id); out.push(id); } };
  (note.related || []).forEach(add);
  noteSections(note.id).forEach(section => (section.related || []).forEach(add));
  return out;
}

function buildNoteIndexes() {
  noteLinksByQuestion = new Map();
  cmdNoteSections = [];
  NotesDB.all().forEach(note => {
    const sections = noteSections(note.id);
    noteRelatedIds(note).forEach(qid => {
      // Scroll target for the back-link: the first section naming this id.
      const hit = sections.find(section => (section.related || []).includes(qid));
      let list = noteLinksByQuestion.get(qid);
      if (!list) { list = []; noteLinksByQuestion.set(qid, list); }
      list.push({ note, sectionIdx: hit ? hit.idx : null });
    });
    sections.forEach(section => {
      const text = cmdCleanBodyText(section.md);
      cmdNoteSections.push({ note, section, text, lower: text.toLowerCase(), sectionLabel: section.title });
    });
  });
}

/** Runs once after init() has rendered and the note files have settled. */
function onNotesLoaded() {
  renderApp();
}

function noteSections(id) {
  const entry = notesCache.get(id);
  return entry && entry.status === 'ok' ? entry.sections : [];
}

function noteLinksForQuestion(qid) {
  return noteLinksByQuestion.get(qid) || [];
}

function clearNotesSelection() {
  state.notesSelected = false;
  state.activeNoteId = null;
}

// Syncs the strip even when activeTab already matches: a hashchange sets it in
// restoreStateFromURL before the note opens.
function switchTabForNotes(topic) {
  if (!VALID_TABS.includes(topic)) return;
  state.activeTab = topic;
  syncTopicTabsActive(topic);
}

/** Sidebar "📚 Notes": the feed lists the topic's notes, nothing is open. */
function selectNotesSection() {
  if (setRoadmapMode(false)) hideRoadmapTooltip();
  state.notesSelected = true;
  state.activeNoteId = null;
  syncTopicTabsActive(state.activeTab);
  pushURLState();
  renderList();
  renderMainPanel();
}

/**
 * Open a whole note. `sectionIdx` (optional) scrolls that H2 card into view —
 * palette hits and question back-links pass it; plain opens land at the top.
 */
function openNote(id, sectionIdx) {
  const note = NotesDB.get(id);
  if (!note) return;
  if (setRoadmapMode(false)) hideRoadmapTooltip();
  const changed = state.activeNoteId !== id;
  switchTabForNotes(note.topic);
  state.notesSelected = true;
  state.activeNoteId = id;
  pushURLState();
  renderList();
  renderMainPanel();
  const pane = document.getElementById('note-body'); // the note's own scroller
  const target = sectionIdx === null || sectionIdx === undefined
    ? null
    : document.querySelector(`#note-body [data-note-section="${Number(sectionIdx)}"]`);
  if (target) {
    target.scrollIntoView({ block: 'start' });
    // Mermaid renders asynchronously and grows the cards above the target;
    // keep the target pinned while that settles, unless the reader scrolls.
    const cards = pane && pane.querySelector('.detail-cards');
    if (cards && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (target.isConnected) target.scrollIntoView({ block: 'start' });
      });
      const stop = () => {
        ro.disconnect();
        pane.removeEventListener('wheel', stop);
        pane.removeEventListener('touchstart', stop);
      };
      ro.observe(cards);
      pane.addEventListener('wheel', stop, { passive: true });
      pane.addEventListener('touchstart', stop, { passive: true });
      setTimeout(stop, 2000);
    }
  } else if (pane && changed) pane.scrollTop = 0;
  const card = document.querySelector('.qcard-note.selected');
  if (card) card.scrollIntoView({ block: 'nearest' });
}

/** Move across the active topic's notes. `wrap` is the feed's ↑/↓ behaviour. */
function stepNote(delta, wrap) {
  if (!state.notesSelected) return;
  // Step through the list the feed shows (the ⭐ filter narrows it).
  const notes = notesForFeed(state.activeTab);
  if (!notes.length) return;
  let idx = notes.findIndex(n => n.id === state.activeNoteId);
  if (idx === -1) idx = delta > 0 ? 0 : notes.length - 1;
  else {
    idx += delta;
    if (wrap) idx = (idx + notes.length) % notes.length;
  }
  if (idx < 0 || idx >= notes.length) return;
  openNote(notes[idx].id);
}

function noteSnippet(md, max) {
  const text = cmdCleanBodyText(md);
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text;
}

/**
 * A note is important when its registry entry says `star: true` — a curated
 * "most asked" set. Deriving it from starred related questions marked almost
 * every note, so the signal meant nothing.
 */
function noteIsImportant(note) {
  return note.star === true;
}

/** The topic's notes as the feed lists them; the ⭐ Important filter keeps only important ones. */
function notesForFeed(topic) {
  const notes = NotesDB.byTopic(topic);
  return state.statusFilter === 'star' ? notes.filter(note => noteIsImportant(note)) : notes;
}

/** Section title without its leading emoji, which the feed chips omit. */
const NOTE_PILL_MAX_ROWS = 2;

/** Trim each note card's section pills to NOTE_PILL_MAX_ROWS lines, ending in "+N". */
function fitNotePillRows(root) {
  root.querySelectorAll('.qcard-note .qcard-tags').forEach(row => {
    row.querySelector('.qcard-tag-more')?.remove();
    const pills = [...row.querySelectorAll('.qcard-tag')];
    pills.forEach(p => { p.style.display = ''; });
    if (!pills.length) return;
    const rowTops = [];
    const fits = el => {
      const top = el.offsetTop;
      if (!rowTops.includes(top)) rowTops.push(top);
      return rowTops.indexOf(top) < NOTE_PILL_MAX_ROWS;
    };
    let cut = pills.findIndex(p => !fits(p));
    if (cut === -1) return;
    pills.slice(cut).forEach(p => { p.style.display = 'none'; });
    const more = document.createElement('span');
    more.className = 'qcard-tag qcard-tag-more';
    row.appendChild(more);
    // The "+N" pill itself must also fit; give back pills until it does.
    for (;;) {
      more.textContent = `+${pills.length - cut}`;
      if (more.offsetTop <= rowTops[NOTE_PILL_MAX_ROWS - 1] || cut === 0) break;
      pills[--cut].style.display = 'none';
    }
  });
}

// Re-fit whenever the feed's width settles or changes (late font load, window
// resize, focus mode): the first fit can run before the final layout.
let notePillObserver = null;
function observeNotePillRows(list) {
  if (notePillObserver || typeof ResizeObserver === 'undefined') return;
  let lastWidth = -1;
  notePillObserver = new ResizeObserver(entries => {
    const width = Math.round(entries[0].contentRect.width);
    if (width === lastWidth || !width) return;
    lastWidth = width;
    fitNotePillRows(list);
  });
  notePillObserver.observe(list);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitNotePillRows(list));
}

function noteSectionTitleLabel(title) {
  const m = NOTE_LEADING_EMOJI_RE.exec(title);
  return (m ? title.slice(m[0].length) : title) || title;
}

/** Feed for the notes section: one .qcard-note per note of the topic. False = no notes. */
function renderNoteFeed(list) {
  const allNotes = NotesDB.byTopic(state.activeTab);
  if (!allNotes.length) {
    clearNotesSelection();
    return false;
  }
  const notes = notesForFeed(state.activeTab);

  const feedTitle = document.getElementById('feed-title');
  if (feedTitle) feedTitle.textContent = '📚 Notes';
  const diffBadge = document.getElementById('feed-diff-badge');
  if (diffBadge) diffBadge.hidden = true;
  const feedEl = document.querySelector('.feed');
  if (feedEl) feedEl.classList.remove('feed--diff-filtered');
  const total = document.getElementById('feed-count-total');
  if (total) total.textContent = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;
  const important = document.getElementById('feed-count-important');
  if (important) important.style.display = 'none';

  if (list) {
    list.innerHTML = '';
    if (!notes.length) {
      const div = document.createElement('div');
      div.className = 'empty-list';
      div.textContent = 'No important notes.';
      list.appendChild(div);
    }
    notes.forEach(note => {
      const chapter = allNotes.findIndex(n => n.id === note.id) + 1;
      const entry = notesCache.get(note.id);
      const failed = Boolean(entry && entry.status === 'error');
      const sections = noteSections(note.id);
      const starred = noteIsImportant(note);
      // Section titles as chips, all rendered; fitNotePillRows trims them to two
      // lines once laid out. Loading and failure keep their own text in this row.
      const chips = sections
        .map(section => `<span class="qcard-tag">${escapeHtml(noteSectionTitleLabel(section.title))}</span>`)
        .join('');
      const tagRow = !entry
        ? '<span class="qcard-note-status">Loading…</span>'
        : failed
          ? '<span class="qcard-note-status">Couldn\'t load this note.</span>'
          : `<div class="qcard-tags">${chips}</div>`;
      const card = document.createElement('div');
      card.className = 'qcard qcard-note'
        + (note.id === state.activeNoteId ? ' selected' : '')
        + (starred ? ' starred' : '')
        + (failed ? ' qcard-note-failed' : '');
      card.dataset.note = note.id;
      card.innerHTML = `
        ${starred ? '<span class="qcard-star" aria-hidden="true">⭐</span>' : ''}
        <div class="qcard-body">
          <div class="qcard-note-head">
            <span class="qcard-note-icon" aria-hidden="true">${escapeHtml(note.icon || '📄')}</span>
            <div class="qcard-title">${escapeHtml(note.title)}</div>
          </div>
          ${tagRow}
          <div class="qcard-note-foot">
            <span class="qcard-note-chip" aria-label="Chapter ${chapter}">Ch. ${chapter}</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => openNote(note.id));
      list.appendChild(card);
    });
    // The cards are in the document, so measuring now forces layout; no frame wait.
    fitNotePillRows(list);
    observeNotePillRows(list);
  }
  return true;
}

/**
 * A non-collapsible bottom block in the .detail-related visual pattern.
 * items: [{ text, onClick }].
 */
function buildLinkBlock(extraClass, icon, label, items) {
  const block = document.createElement('div');
  block.className = `detail-related ${extraClass}`;
  block.innerHTML = `
    <div class="notion-block-header">
      <span class="notion-icon">${icon}</span>
      <span class="notion-label">${escapeHtml(label)}</span>
    </div>
    <div class="notion-block-body"></div>
  `;
  const body = block.querySelector('.notion-block-body');
  items.forEach(item => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'related-item';
    row.innerHTML = `<span class="related-title">${escapeHtml(item.text)}</span>`;
    row.addEventListener('click', item.onClick);
    body.appendChild(row);
  });
  return block;
}

/**
 * One full-width card in createDetailCard's markup. Titled cards toggle like
 * question cards but always render expanded — notes ignore Learn/Quiz, and no
 * collapse state is stored. The untitled lead card has no header to click.
 */
function createNoteCard(icon, label, md) {
  const block = document.createElement('div');
  block.className = 'notion-block db-full note-card' + (label ? '' : ' note-lead');
  const body = document.createElement('div');
  body.className = 'notion-block-body';
  if (label) {
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'notion-block-header';
    head.setAttribute('aria-expanded', 'true');
    head.innerHTML = `<span class="notion-chevron">▼</span>${icon ? `<span class="notion-icon">${escapeHtml(icon)}</span>` : ''}<span class="notion-label">${escapeHtml(label)}</span>`;
    wireCardToggle(block, head, body);
    block.appendChild(head);
  }
  body.innerHTML = renderMarkdown(md);
  // Wide tables pan inside their own box instead of stretching the card.
  body.querySelectorAll('table').forEach(table => {
    const wrap = document.createElement('div');
    wrap.className = 'note-table-wrap';
    table.replaceWith(wrap);
    wrap.appendChild(table);
  });
  block.appendChild(body);
  return { block, body };
}

const NOTE_LEADING_EMOJI_RE = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍(?:\p{Extended_Pictographic})|\p{Emoji_Modifier})*)\s*/u;

/** The whole note: one card per H2 (its H3s render inline), then related questions. */
function renderNotePane(note) {
  const badge = document.getElementById('note-badge');
  const titleEl = document.getElementById('note-title');
  const pos = document.getElementById('note-pos');
  const prevBtn = document.getElementById('note-prev');
  const nextBtn = document.getElementById('note-next');
  const body = document.getElementById('note-body');
  if (!note || !body) return;

  const topicNotes = NotesDB.byTopic(note.topic);
  const nIdx = topicNotes.findIndex(n => n.id === note.id);
  const entry = notesCache.get(note.id);
  const sections = noteSections(note.id);

  if (badge) badge.textContent = '📚 Note';
  const star = document.getElementById('note-star');
  if (star) star.textContent = noteIsImportant(note) ? '⭐' : '';
  if (pos) pos.textContent = nIdx >= 0 ? `Ch. ${nIdx + 1} / ${topicNotes.length}` : '';
  // The chapter number is the registry position; ‹ › walk the visible feed list.
  const feedNotes = notesForFeed(note.topic);
  const fIdx = feedNotes.findIndex(n => n.id === note.id);
  if (prevBtn) prevBtn.disabled = fIdx <= 0;
  if (nextBtn) nextBtn.disabled = fIdx === -1 || fIdx >= feedNotes.length - 1;
  if (titleEl) titleEl.textContent = `${note.icon || '📄'} ${note.title}`;

  body.innerHTML = '';
  if (!sections.length) {
    const msg = document.createElement('div');
    msg.className = 'empty-list';
    msg.textContent = entry ? "Couldn't load this note." : 'Loading note…';
    body.appendChild(msg);
    return;
  }

  const cards = document.createElement('div');
  cards.className = 'detail-cards';
  body.appendChild(cards);
  if (entry.summary) {
    const lead = createNoteCard('', '', `*${entry.summary}*`);
    cards.appendChild(lead.block);
  }
  sections.forEach(section => {
    const m = NOTE_LEADING_EMOJI_RE.exec(section.title);
    const icon = m ? m[1] : '';
    const label = (m ? section.title.slice(m[0].length) : section.title) || section.title;
    const card = createNoteCard(icon, label, section.md);
    card.block.dataset.noteSection = String(section.idx);
    cards.appendChild(card.block);
    runMermaidInContainer(card.body);
  });
  // Reference links in notes open outside the app so the reader keeps their place.
  body.querySelectorAll('a[href^="http"]').forEach(a => {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.classList.add('note-ext-link');
  });

  const related = noteRelatedIds(note).map(getQuestionById).filter(Boolean);
  if (related.length) {
    body.appendChild(buildLinkBlock('note-related', '🔗', 'Related questions', related.map(rel => ({
      text: `#${rel.num} — ${rel.title}`,
      onClick: () => selectQuestion(rel.id),
    }))));
  }
}

/** Palette: note sections scored like question titles (title words) or body hits. */
function cmdNoteMatches(freeText, terms) {
  const direct = [];
  const body = [];
  cmdNoteSections.forEach(item => {
    const title = cmdFuzzyScore(item.section.title, freeText);
    const noteTitle = cmdFuzzyScore(item.note.title, freeText);
    if (title || noteTitle) {
      direct.push({
        note: item.note,
        // A note-title-only hit opens the note at its top.
        sectionIdx: title ? item.section.idx : null,
        direct: true,
        score: 3 * (title ? title.score : 0) + 2 * (noteTitle ? noteTitle.score : 0),
        titleHtml: cmdHighlightHtml(item.section.title, title ? title.positions : null),
        snippetHtml: escapeHtml(noteSnippet(item.section.md, CMD_SNIPPET_WINDOW)),
        groupLabel: null,
      });
      return;
    }
    if (!terms.length) return;
    // Whole-word hits, like cmdPostings: every term must be a word here.
    let min = Infinity;
    let max = -1;
    for (const term of terms) {
      const re = new RegExp(`(^|[^a-z0-9])${term.replace(/\+/g, '\\+')}(?![a-z0-9])`);
      const m = re.exec(item.lower);
      if (!m) return;
      const at = m.index + m[1].length;
      if (at < min) min = at;
      if (at > max) max = at;
    }
    body.push({
      note: item.note,
      sectionIdx: item.section.idx,
      direct: false,
      score: 25 + (terms.length > 1 && max - min < 80 ? 12 : 0),
      titleHtml: escapeHtml(item.section.title),
      snippetHtml: cmdSnippetInnerHtml(item, min, terms),
      groupLabel: null,
    });
  });
  direct.sort((a, b) => b.score - a.score);
  body.sort((a, b) => b.score - a.score);
  return direct.concat(body);
}

/** Palette row for a note entry: 📚 badge, note › section, snippet. */
function createCmdNoteRow(entry) {
  const row = document.createElement('div');
  row.className = 'qcard qcard-note cmd-result-item cmd-note-row';
  row.innerHTML = `
    <div class="qcard-body">
      <div class="qcard-title"><span class="cmd-note-badge" aria-hidden="true">📚</span><span class="cmd-note-path">${escapeHtml(entry.note.title)} ›</span> ${entry.titleHtml}</div>
      ${entry.snippetHtml ? `<div class="cmd-snippet">${entry.snippetHtml}</div>` : ''}
    </div>
  `;
  return row;
}

// ── Select a question ──────────────────────────────────────────
function selectQuestion(id) {
  // Opening a question is the pane saying "show me this answer", so roadmap mode
  // ends here — every path into a question (feed card, arrow keys, palette, roadmap
  // cell, hash link) funnels through this function.
  setRoadmapMode(false);
  clearNotesSelection();

  // Push to history (only if not navigating via history buttons)
  if (!state._historyNav) {
    // Truncate forward history
    state.history = state.history.slice(0, state.historyIdx + 1);
    state.history.push(id);
    state.historyIdx = state.history.length - 1;
  }
  state._historyNav = false;

  state.selectedId = id;
  // Switch tab if the selected question belongs to a different category. The
  // strip syncs unconditionally: a hashchange has already set activeTab via
  // restoreStateFromURL, so a "did it change" test would skip it.
  const _q = getQuestionById(id);
  if (_q) {
    state.activeTab = _q.type;
    syncTopicTabsActive(_q.type);
    state.activeFeedSection = { type: _q.type, section: _q.section };
    clearFeedSectionPin();
  }
  state.seen.add(id);
  saveSeen();
  state.cardRevealed = state.learningMode;
  pushURLState();
  renderList();
  renderMainPanel();
  // Scroll selected into view
  const el = document.querySelector('.q-item.selected');
  if (el) el.scrollIntoView({ block: 'nearest' });
}

// ── Render main panel ──────────────────────────────────────────
function renderMainPanel() {
  const emptyState = document.getElementById('detail-empty');
  const questionView = document.getElementById('detail-question');
  const roadmapView = document.getElementById('detail-roadmap');
  const noteView = document.getElementById('detail-note');

  // Roadmap mode owns the pane. Hiding #detail-question takes the per-question
  // header (num / star / difficulty / rating slider) and the Tags/Related
  // bottom bar with it — they are children of that view, so there is nothing
  // else to switch off.
  if (state.showRoadmap) {
    if (emptyState) emptyState.classList.add('hidden');
    if (questionView) questionView.classList.add('hidden');
    if (noteView) noteView.classList.add('hidden');
    renderRoadmapPane();
    return;
  }

  if (roadmapView) roadmapView.classList.add('hidden');
  hideRoadmapTooltip();

  // A concept note owns the pane next (see renderNotePane).
  if (state.notesSelected) {
    if (questionView) questionView.classList.add('hidden');
    const note = state.activeNoteId ? NotesDB.get(state.activeNoteId) : null;
    if (emptyState) emptyState.classList.toggle('hidden', Boolean(note));
    if (noteView) noteView.classList.toggle('hidden', !note);
    if (note) renderNotePane(note);
    return;
  }
  if (noteView) noteView.classList.add('hidden');

  if (!state.selectedId) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (questionView) questionView.classList.add('hidden');
    
    return;
  }

  const q = getQuestionById(state.selectedId);
  if (!q) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (questionView) questionView.classList.add('hidden');
    
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');
  if (questionView) questionView.classList.remove('hidden');

  // Header strip (unchanged ids for rating buttons / history)
  const qvNum = document.getElementById('qv-num');
  if (qvNum) qvNum.textContent = `#${q.num}`;
  // Same numbering as the feed card chip: place in the sorted feed list.
  const qvPos = document.getElementById('qv-pos');
  if (qvPos) {
    const feedQs = getSortedFeedQuestions();
    const qIdx = feedQs.findIndex(x => x.id === q.id);
    qvPos.hidden = qIdx < 0;
    qvPos.textContent = qIdx < 0 ? '' : `Q${qIdx + 1} / ${feedQs.length}`;
  }
  updateQuestionStepButtons();
  const diffBadge = document.getElementById('qv-diff');
  if (diffBadge) {
    diffBadge.className = `diff-badge ${q.difficulty}`;
    const diffMap = DIFFICULTY_LABELS;
    diffBadge.textContent = diffMap[q.difficulty] || q.difficulty;
  }
  const qvStar = document.getElementById('qv-star');
  if (qvStar) qvStar.textContent = q.star ? '⭐' : '';

  const titleEl = document.getElementById('detail-title');
  if (titleEl) titleEl.innerHTML = titleHtml(q.title);

  // Render tags in the header
  const qvTags = document.getElementById('qv-tags');
  if (qvTags) {
    qvTags.innerHTML = '';
    (q.tags || []).forEach(tag => {
      const chip = document.createElement('span');
      chip.className = 'tag-chip qv-tag' + (state.tagFilters.includes(tag) ? ' active' : '');
      chip.textContent = tag;
      chip.addEventListener('click', () => toggleTagFilter(tag));
      qvTags.appendChild(chip);
    });
    qvTags.hidden = (q.tags || []).length === 0;
  }

  const detailBody = document.getElementById('detail-body');
  if (detailBody) {
    detailBody.innerHTML = '';

    // Cards container (grid for two-column layout)
    const cardsContainer = document.createElement('div');
    cardsContainer.className = 'detail-cards';
    detailBody.appendChild(cardsContainer);

    // Layout is declared data (DETAIL_LAYOUT); values come straight from the
    // question, except behavioral content, which still parses `answer`.
    const values = collectDetailValues(q);
    const rows = buildDetailRows(q, values);

    rows.forEach(row => {
      if (row.stage) {
        const stage = document.createElement('div');
        stage.className = 'db-stage';
        stage.setAttribute('role', 'separator');
        const circled = ['①', '②', '③', '④', '⑤', '⑥'][row.num - 1] || String(row.num);
        stage.innerHTML = `<span class="db-stage-label">${circled} ${escapeHtml(row.stage)}`
          + `${row.minutes ? ` · ${row.minutes} min` : ''}</span>`;
        cardsContainer.appendChild(stage);
        return;
      }
      if (row.band) {
        // Packed run of single-card rows (see buildDetailRows): one grid
        // item spanning the body and hosting its own two columns, filled in
        // declared order by plain ROW flow — card 1 lands at (row 1, col 1)
        // and card 2 at (row 1, col 2) side by side, and a 3rd card falls to
        // (row 2, col 1) at half width. Every row is sized by `.db-band`'s
        // `grid-auto-rows: max-content`, so the renderer writes no row
        // template — with all rows max-content, the old inline
        // `repeat(min(n,2), max-content)` was cosmetic. And `grid-auto-flow:
        // column` must not come back: it was the regression that put both
        // cards of every 2-card band in the first column and left the second
        // one empty. The two-column template is the container query's opt-in
        // in style.css; the one-column state is a plain vertical stack.
        const band = document.createElement('div');
        band.className = 'db-band';
        const bodies = [];
        row.band.forEach(key => {
          const card = createDetailCard(q, values, key, 'db-half', false);
          band.appendChild(card.block);
          bodies.push(card.body);
        });
        cardsContainer.appendChild(band);
        bodies.forEach(b => runMermaidInContainer(b));
        return;
      }
      const card = createDetailCard(q, values, row.key, row.width, row.rowStart);
      cardsContainer.appendChild(card.block);
      runMermaidInContainer(card.body);
    });

    // Related questions: a non-collapsible block after the cards. Skipped for
    // system design by the owner's choice.
    const relatedQuestions = (q.related || []).map(relId => getQuestionById(relId)).filter(Boolean);
    if (relatedQuestions.length > 0 && q.type !== 'system-design') {
      detailBody.appendChild(buildLinkBlock('detail-related-questions', '🔗', 'Related Questions', relatedQuestions.map(rel => ({
        text: `#${rel.num} — ${rel.title}`,
        onClick: () => selectQuestion(rel.id),
      }))));
    }

    // Question → concept-note back-links (every topic, system design included).
    const noteLinks = noteLinksForQuestion(q.id);
    if (noteLinks.length) {
      detailBody.appendChild(buildLinkBlock('detail-notes-links', '📚', 'Notes', noteLinks.map(link => ({
        text: `${link.note.icon || '📄'} ${link.note.title}`,
        onClick: () => openNote(link.note.id, link.sectionIdx),
      }))));
    }
  }

  // The memory slider appears once the answer is revealed.
  const ratingBar = document.getElementById('rating-bar');
  if (ratingBar) ratingBar.classList.toggle('hidden', !state.cardRevealed);

  updateRatingButtons(q.id);
  syncDetailSectionChip(q);

  const quizCover = document.getElementById('quiz-reveal-cover');
  const quizCovered = !state.learningMode && !state.cardRevealed;
  if (detailBody) detailBody.classList.toggle('quiz-covered', quizCovered);
  if (quizCover) quizCover.classList.toggle('hidden', !quizCovered);
}

function revealCard() {
  if (state.cardRevealed) return;
  if (!state.selectedId) return;
  state.cardRevealed = true;
  renderMainPanel();
}

/** #mode-toggle is a role="switch": "on" (and `.active`) = Quiz. */
function syncLearningModeUI() {
  const btn = document.getElementById('mode-toggle');
  if (btn) {
    btn.classList.toggle('active', !state.learningMode);
    btn.setAttribute('aria-checked', String(!state.learningMode));
    const modeText = btn.querySelector('.mode-text');
    if (modeText) modeText.textContent = state.learningMode ? 'Learn' : 'Quiz';
  }
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.classList.toggle('learning-mode', state.learningMode);
}

function toggleLearningMode() {
  state.learningMode = !state.learningMode;
  saveLearningMode();
  syncLearningModeUI();
  if (state.selectedId) {
    state.cardRevealed = state.learningMode;
    renderMainPanel();
  }
}


/**
 * Set roadmap mode, persist it and sync the switch. Deliberately does not
 * render: every caller already has a render of its own (selectQuestion,
 * toggleRoadmap, init), and a second one would rebuild the pane mid-keystroke.
 * Returns true when the mode actually changed.
 */
function setRoadmapMode(on) {
  const next = Boolean(on);
  if (state.showRoadmap === next) return false;
  state.showRoadmap = next;
  saveRoadmapMode();
  syncRoadmapToggleUI();
  return true;
}

/** #roadmap-btn is a role="switch", so its state lands on aria-checked (never a
    "pressed" attribute, which is the toggle-button contract). */
function syncRoadmapToggleUI() {
  const btn = document.getElementById('roadmap-btn');
  if (!btn) return;
  btn.classList.toggle('active', state.showRoadmap);
  btn.setAttribute('aria-checked', state.showRoadmap ? 'true' : 'false');
}

function toggleRoadmap() {
  const on = !state.showRoadmap;
  setRoadmapMode(on);
  if (!on) hideRoadmapTooltip();
  renderApp();
  if (on) {
    // Opening lands on the row holding the question that was already open (with
    // no selection, on the top of the matrix). Asked for *after* the render, so
    // the row it looks for is in the DOM by the time it is looked for.
    const q = state.selectedId ? getQuestionById(state.selectedId) : null;
    roadmapShowRow(q ? q.type : null, q ? q.section : null);
  }
}

function exitRoadmapMode() {
  if (!setRoadmapMode(false)) return;
  hideRoadmapTooltip();
  renderApp();
}

// ── Roadmap matrix ───────────────────────────────────────────────
//
// A section-by-question MATRIX: four labelled topic blocks, one row per question
// `section` (27 rows), one heatmap cell per question (357 cells) laid across that
// row. The branching trunk→branch→twig→leaf tree this replaced is gone — no trunk
// geometry, no per-row known tally, no twig label row. One continuous scroll; no
// drill-down state. A cell is a real `<a href="#<id>">`, so ⌘/middle-click opens
// a question through the app's own hash routing with no extra code.
//
// Cell identity: cell size and gutter are the sheet's `--rm-cell` / `--rm-gap`
// tokens (never inlined here); encoding is hue = difficulty (`rm-diff-E|M|H`),
// alpha = memory (`rm-mem-0…3`, ONLY from detailMemorySliderValueForId), a bold
// border = starred (`rm-star` — the sheet thickens the cell's edge, NOT a ★ glyph
// inside the cell), and the browser's own focus ring for the roving tab stop.
// There is no you-are-here and no next-gap mark; the current question's `rm-cur`
// outline is gated behind ROADMAP_MARK_CURRENT below.
//
// Column order inside a row is starred-first, then E → M → H, stable on data
// order (roadmapColumnOrder). Every number the pane prints — the `<n> questions,
// <m> starred` block headers and the aggregate — is read back off the cells the
// builders just emitted, one derivation per fact, so a count and its cells cannot
// disagree.
//
// Lessons kept from the tree: `known` is rating === 'know' (never "any rating");
// every cell is its own link (no card-wide click handler); one roving tab stop.
const ROADMAP_ROW_KEY_SEP = '\u0000'; // separator for the (topic, section) row key
// — `Concurrency` is a section of android AND data-structures and `Architecture`
// of android AND system-design, so with four blocks on screen the section name
// alone is not an identifier.
// Cell size (22px, `--rm-cell`) and gutter (3px) are style.css tokens — never
// inlined here; this file only emits the matrix structure and classes.
const ROADMAP_MARK_CURRENT = true; // gate the open question's `rm-cur` outline.
// The user is still choosing between "no mark" and a 1px outline in the mock, so
// flipping this one constant adds or drops it without touching the builders.
const ROADMAP_MATRIX_TOPICS = ['data-structures', 'android', 'system-design', 'behavioral'];
// Matrix block order is FIXED; it matches the VALID_TABS tab order (DSA, Android, System Design, Behaviour).
// Geometry read from getBoundingClientRect is px, so the two gaps that are really
// sheet lengths are declared in rem and converted through the live root font size
// (the same reading runMermaidInContainer uses): at ladder 70% they shrink with
// everything else instead of drifting. The sticky head is measured, not assumed.
const ROADMAP_TOOLTIP_GAP_REM = 0.5; // air between a cell and its tooltip
const ROADMAP_SCROLL_PAD_REM = 0.5;  // air under the pinned head when jumping to a row
function roadmapRem() {
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(px) && px > 0 ? px : 16;
}
const roadmapTooltipGap = () => ROADMAP_TOOLTIP_GAP_REM * roadmapRem();
const roadmapScrollPad = () => ROADMAP_SCROLL_PAD_REM * roadmapRem();

let roadmapCells = [];             // every cell, in matrix row-major order — the roving order
let roadmapRows = [];              // one array of cell elements per row, global order (keyboard grid)
let roadmapRowIndexOf = new Map(); // 'topic\u0000section' → global row index (jump/scroll requests)
let roadmapScrollRequest = null;   // { topic, section, block } | null
let roadmapTooltipEl = null;
let roadmapTipSubject = null;
let roadmapMatrixEl = null;        // the #roadmap-matrix host, found or made once

/** The open question, wherever its row sits — used by Jump-to-current and the
 *  enter-roadmap scroll. */
function roadmapCurrentQuestion() {
  return state.selectedId ? getQuestionById(state.selectedId) : null;
}

/** Column order inside a row: starred first, then difficulty E → M → H; ties keep
 *  data order. Only `q.star` and `q.difficulty` feed the key, and the trailing
 *  original-index tie-break makes it provably stable and deterministic without
 *  trusting Array#sort, so a re-render of the same data can never reshuffle. */
function roadmapColumnOrder(items) {
  const rank = { E: 0, M: 1, H: 2 };
  const rankOf = q => (rank[q.difficulty] === undefined ? 3 : rank[q.difficulty]);
  return items
    .map((q, i) => ({ q, i }))
    .sort((a, b) => (a.q.star === b.q.star ? 0 : a.q.star ? -1 : 1)
      || (rankOf(a.q) - rankOf(b.q))
      || (a.i - b.i))
    .map(x => x.q);
}

/**
 * THE single grouping for the roadmap matrix: one entry per question `section`,
 * `{ topic, section, items }`, in the exact order the renderer walks it — topic
 * blocks in the fixed ROADMAP_MATRIX_TOPICS order, rows in data order within a
 * block, columns in roadmapColumnOrder (starred-first, then E → M → H). Every
 * candidate frame (V1 plain blocks, V2 per-row known bar, V3 weakest-sections
 * strip, V4 Now/Next/Later by memory state) shares this list and differs only in
 * how the render loop WRAPS it, so switching frames is a renderer change, not a
 * data-model change. It deliberately carries NO counts: every printed number is
 * read back off the emitted cells. Membership and section order come from
 * `data/roadmaps.js` (RoadmapDB), never a second hand-maintained list.
 */
function roadmapSections() {
  const byId = new Map(questions.map(q => [q.id, q]));
  const rows = [];
  ROADMAP_MATRIX_TOPICS.forEach(topic => {
    const roadmap = RoadmapDB ? RoadmapDB.getRoadmap(topic) : [];
    roadmap.forEach(band => {
      rows.push({
        topic,
        section: band.milestone,
        items: roadmapColumnOrder(band.questions.map(id => byId.get(id)).filter(Boolean)),
      });
    });
  });
  return rows;
}

/** Full state in the accessible name. A matrix cell shows no text, so the
 *  aria-label is the ONLY place the id, section, difficulty word, importance,
 *  memory word and the hidden/un-hide affordance are stated — it must be accurate,
 *  because nothing else marks those facts. `pos`/`total` are the cell's column
 *  position within its row in the order actually rendered (starred-first, then
 *  E → M → H), because the arrows walk that order. */
function roadmapCellAriaLabel(q, sectionName, pos, total) {
  const mem = detailMemorySliderValueForId(q.id);
  const bits = [
    q.title,
    `Section ${sectionName}`,
    `Question ${pos} of ${total}`,
    `id ${q.id}`,
    DIFFICULTY_LABELS[q.difficulty] || q.difficulty,
    `Memory: ${MEMORY_LABELS[mem]}`,
  ];
  if (q.star) bits.push('Important');
  return bits.join('. ');
}

/** One matrix cell: a real anchor carrying its whole state in classes + aria-label.
 *  `rm-star` marks importance (B draws a bold border on the cell — never a ★ glyph
 *  inside it), difficulty is hue (`rm-diff-*`), memory is alpha (`rm-mem-*`, ONLY
 *  from detailMemorySliderValueForId). The open question gets `rm-cur` only while
 *  ROADMAP_MARK_CURRENT is on. `data-rmr` (row) and `data-rmc` (column) drive the
 *  ragged-grid arrow model. */
function roadmapBuildCell(q, topic, sectionName, rowIndex, colIndex, total) {
  const cell = document.createElement('a');
  cell.className = `rm-cell rm-diff-${q.difficulty} rm-mem-${detailMemorySliderValueForId(q.id)}`
    + (q.star ? ' rm-star' : '')
    + (ROADMAP_MARK_CURRENT && q.id === state.selectedId ? ' rm-cur' : '');
  cell.href = `#${q.id}`;
  cell.dataset.rmq = q.id;
  cell.dataset.rmb = topic;
  cell.dataset.rmr = String(rowIndex);
  cell.dataset.rmc = String(colIndex);
  // One tab stop for the whole matrix: arrows move the roving focus (see
  // onRoadmapGridKeyDown); Tab moves to the next control outside it.
  cell.tabIndex = -1;
  cell.setAttribute('aria-label', roadmapCellAriaLabel(q, sectionName, colIndex + 1, total));
  return cell;
}

/**
 * A matrix row = the section label, then its cell grid (`div.rm-cells[role=group]`).
 * `row` is one entry from roadmapSections — `{ topic, section, items }` — and
 * `rowIndex` is its GLOBAL row index across all blocks (data-rmr), so a jump or a
 * frame regrouping needs only the walk order, not a per-block offset. Hidden
 * questions are simply part of `items` and render like every other cell. The only
 * visible label is the section name; an optional `rm-row-sub` would appear only if
 * a frame turns labels on, so rows are name-only by default. No per-row known or
 * E/M/H tally — the tree's twig label row is gone.
 */
function roadmapBuildRow(row, rowIndex) {
  const el = document.createElement('div');
  el.className = 'rm-row';
  el.dataset.topic = row.topic;
  el.dataset.section = row.section;

  const lab = document.createElement('div');
  lab.className = 'rm-row-lab';
  const name = document.createElement('div');
  name.className = 'rm-row-name';
  name.title = row.section;
  name.textContent = row.section;
  lab.appendChild(name);
  // rm-row-sub is emitted only when a labels option is on; no current frame asks,
  // so it is deliberately absent from the default path.

  const cells = document.createElement('div');
  cells.className = 'rm-cells';
  cells.setAttribute('role', 'group');
  cells.setAttribute('aria-label',
    `${row.section}: ${row.items.length} question${row.items.length === 1 ? '' : 's'}`);
  const total = row.items.length;
  const rowCells = [];
  row.items.forEach((q, i) => {
    const cell = roadmapBuildCell(q, row.topic, row.section, rowIndex, i, total);
    cells.appendChild(cell);
    rowCells.push(cell);
    roadmapCells.push(cell);
  });

  el.appendChild(lab);
  el.appendChild(cells);
  return { el, rowCells };
}

/**
 * One topic block: `section.rm-block[data-topic]` with an `h2.rm-block-hd`
 * (`span.rm-block-name` + `span.rm-block-count`) then its rows. `rows` are the
 * roadmapSections entries belonging to this topic and `startRow` is the first
 * GLOBAL row index, so data-rmr stays unique across the whole matrix. The header's
 * "<n> questions, <m> starred" is read back off the cells just emitted (their
 * classes), never a second data pass. Grouping rows into blocks is a render-loop
 * concern: roadmapSections stays the canonical order, so a frame that regroups
 * (V4 Now/Next/Later) changes only what it hands to the render loop, not here.
 */
function roadmapBuildBlock(topic, label, rows, startRow) {
  const el = document.createElement('section');
  el.className = 'rm-block';
  el.dataset.topic = topic;
  el.setAttribute('aria-labelledby', `rm-block-${topic}`);

  const hd = document.createElement('h2');
  hd.className = 'rm-block-hd';
  const name = document.createElement('span');
  name.className = 'rm-block-name';
  name.id = `rm-block-${topic}`;
  name.textContent = label;
  const count = document.createElement('span');
  count.className = 'rm-block-count';
  hd.appendChild(name);
  hd.appendChild(count);
  el.appendChild(hd);

  const blockCells = [];
  let rowIndex = startRow;
  rows.forEach(row => {
    roadmapRowIndexOf.set(`${topic}${ROADMAP_ROW_KEY_SEP}${row.section}`, rowIndex);
    const built = roadmapBuildRow(row, rowIndex);
    roadmapRows.push(built.rowCells);
    for (let i = 0; i < built.rowCells.length; i++) blockCells.push(built.rowCells[i]);
    rowIndex += 1;
    el.appendChild(built.el);
  });

  // Read the block's own numbers off the cells it just emitted — one derivation.
  const starred = blockCells.filter(c => c.classList.contains('rm-star')).length;
  count.textContent = `${blockCells.length} questions, ${starred} starred`;
  return { el, rowCount: rows.length };
}

// ── Roadmap matrix host ──────────────────────────────────────────
/** The matrix host under #detail-roadmap: components/detail-panel.html ships
 *  #roadmap-matrix; prefer that node, else append one once. Idempotent. */
function roadmapMatrixHost() {
  if (roadmapMatrixEl && roadmapMatrixEl.parentNode) return roadmapMatrixEl;
  const found = document.getElementById('roadmap-matrix');
  if (found) { roadmapMatrixEl = found; return found; }
  const pane = document.getElementById('detail-roadmap');
  if (!pane) return null;
  const host = document.createElement('div');
  host.id = 'roadmap-matrix';
  host.className = 'roadmap-matrix';
  pane.appendChild(host);
  roadmapMatrixEl = host;
  return host;
}

/** Partition the canonical roadmapSections() list into topic blocks — consecutive
 *  same-topic rows. This is a RENDER-LOOP step: a frame that regroups (V4
 *  Now/Next/Later) replaces THIS function, not the data model. Returns
 *  { topic, label, rows[] } in walk order (four blocks, 27 rows total). */
function roadmapGroupBlocks(sections) {
  const blocks = [];
  let cur = null;
  sections.forEach(row => {
    if (!cur || cur.topic !== row.topic) {
      cur = { topic: row.topic, label: TOPIC_LABELS[row.topic] || row.topic, rows: [] };
      blocks.push(cur);
    }
    cur.rows.push(row);
  });
  return blocks;
}

function renderRoadmapPane() {
  const pane = document.getElementById('detail-roadmap');
  if (!pane) return;
  const host = roadmapMatrixHost();
  if (!host) return;

  const titleEl = document.getElementById('roadmap-title');
  const aggregateEl = document.getElementById('roadmap-aggregate');
  const jumpBtn = document.getElementById('roadmap-jump');

  // Re-rendering replaces every cell, so keep the two things a user can feel:
  // where the pane was scrolled, and where the keyboard was.
  const wasVisible = !pane.classList.contains('hidden');
  const keptScroll = wasVisible ? pane.scrollTop : 0;
  const focused = document.activeElement;
  const keptId = wasVisible && focused && focused.classList
    && focused.classList.contains('rm-cell') ? focused.dataset.rmq : null;

  pane.classList.remove('hidden');

  const sections = roadmapSections();
  roadmapCells = [];
  roadmapRows = [];
  roadmapRowIndexOf = new Map();

  // The pane holds all four topics, so the head is app-wide.
  if (titleEl) titleEl.textContent = '🗺️ Roadmap · all topics';
  if (jumpBtn) jumpBtn.disabled = !roadmapCurrentQuestion();

  host.innerHTML = '';
  let startRow = 0;
  roadmapGroupBlocks(sections).forEach(block => {
    const built = roadmapBuildBlock(block.topic, block.label, block.rows, startRow);
    startRow += built.rowCount;
    host.appendChild(built.el);
  });
  if (!roadmapCells.length) {
    const empty = document.createElement('div');
    empty.className = 'roadmap-empty';
    empty.textContent = 'No roadmap data loaded yet.';
    host.appendChild(empty);
  }
  if (aggregateEl) {
    // Both header numbers are counted off the cells just emitted — one derivation,
    // the same rule as the block headers; `known` is rm-mem-3 (= rating 'know').
    const known = roadmapCells.filter(c => c.classList.contains('rm-mem-3')).length;
    aggregateEl.textContent = `${known} of ${roadmapCells.length} known`;
    aggregateEl.title = 'Only “Knew” counts as known.';
  }

  // Re-pick the roving tab stop: keep the keyboard where it was if that question is
  // still on the matrix, else the open question, else the first cell of the row
  // being jumped to, else the first cell.
  const cellById = new Map(roadmapCells.map(c => [c.dataset.rmq, c]));
  let active = (keptId && cellById.get(keptId)) || null;
  if (!active && state.selectedId) active = cellById.get(state.selectedId) || null;
  if (!active && roadmapScrollRequest && roadmapScrollRequest.section) {
    const ri = roadmapRowIndexOf.get(
      `${roadmapScrollRequest.topic}${ROADMAP_ROW_KEY_SEP}${roadmapScrollRequest.section}`);
    if (ri != null && roadmapRows[ri] && roadmapRows[ri].length) active = roadmapRows[ri][0];
  }
  if (!active) active = roadmapCells[0] || null;
  roadmapSetActiveCell(active);

  if (wasVisible && !roadmapScrollRequest) pane.scrollTop = keptScroll;
  if (keptId && active && document.contains(active)) {
    try {
      active.focus({ preventScroll: true });
    } catch (e) {
      active.focus();
    }
  }
  applyRoadmapScrollRequest();
}

/** Roving tabindex: the map keeps exactly one tab stop, on `cell`. */
function roadmapSetActiveCell(cell) {
  roadmapCells.forEach(c => { c.tabIndex = c === cell ? 0 : -1; });
}

function roadmapFocusCell(cell) {
  if (!cell) return;
  roadmapSetActiveCell(cell);
  if (typeof cell.focus === 'function') cell.focus();
}

/**
 * Ask the pane to land on a section ROW (null, null = the top of the matrix) and
 * take the jump now if the DOM is already there. Safe to call before or after a
 * render, which is what lets a topic switch, a sidebar click and Jump-to-current
 * share one path. Both halves of the key matter: section names repeat across
 * topics, so a row is only ever identified by its (topic, section) pair.
 */
function roadmapShowRow(topic, section) {
  roadmapScrollRequest = { topic: topic || null, section: section || null, block: false };
  applyRoadmapScrollRequest();
}

/** A topic-tab click lands on that topic's block head, keeping roadmap mode —
 *  the matrix no longer restarts at the top of the pane. */
function roadmapShowBlock(topic) {
  roadmapScrollRequest = { topic: topic || null, section: null, block: true };
  applyRoadmapScrollRequest();
}

function roadmapBlockElement(topic) {
  const pane = document.getElementById('detail-roadmap');
  if (!pane || !topic) return null;
  return Array.prototype.find.call(
    pane.querySelectorAll('.rm-block'),
    el => el.dataset.topic === topic
  ) || null;
}

function roadmapRowElement(topic, section) {
  const pane = document.getElementById('detail-roadmap');
  if (!pane || !section) return null;
  return Array.prototype.find.call(
    pane.querySelectorAll('.rm-row'),
    el => el.dataset.topic === topic && el.dataset.section === section
  ) || null;
}

function applyRoadmapScrollRequest() {
  const req = roadmapScrollRequest;
  if (!req) return;
  const pane = document.getElementById('detail-roadmap');
  // No pane, or a pane that is still hidden: keep the request so the render that
  // shows the pane can take the jump.
  if (!pane || pane.classList.contains('hidden')) return;
  roadmapScrollRequest = null;

  if (!req.section && !req.block) {
    pane.scrollTop = 0;
    return;
  }
  const target = req.section
    ? roadmapRowElement(req.topic, req.section)
    : roadmapBlockElement(req.topic);
  // A row or block that is not in the matrix (a tab moved under us, a renamed
  // section) must not yank the pane somewhere the user did not ask for.
  if (!target) return;

  const head = pane.querySelector('.roadmap-head');
  const top = target.getBoundingClientRect().top - pane.getBoundingClientRect().top
    + pane.scrollTop - (head ? head.offsetHeight : 0) - roadmapScrollPad();
  const clamped = Math.max(0, Math.round(top));
  if (typeof pane.scrollTo === 'function') {
    pane.scrollTo({ top: clamped, behavior: roadmapScrollBehavior() });
  } else {
    pane.scrollTop = clamped;
  }
  roadmapFlashRow(target);
}

function roadmapScrollBehavior() {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduce ? 'auto' : 'smooth';
}

/** Transient: the jump is invisible on a row/block already at the top. B styles
 *  `.rm-row-flash`; the old `.twig-flash` keyframe is retired with the tree. */
function roadmapFlashRow(el) {
  el.classList.remove('rm-row-flash');
  void el.offsetWidth;
  el.classList.add('rm-row-flash');
  const clear = () => el.classList.remove('rm-row-flash');
  el.addEventListener('animationend', clear, { once: true });
  setTimeout(clear, 1200);
}

// ── Roadmap tooltip ──────────────────────────────────────────────
/**
 * One element, appended to `document.body`. It cannot live in the pane:
 * `.detail-inner` has `container: detail / inline-size`, and inline-size
 * containment makes that box the containing block for `position: fixed`
 * descendants — a fixed tooltip inside it would be positioned against the pane,
 * not the window (the same trap that forces the diagram modal to body level).
 */
function roadmapTip() {
  if (roadmapTooltipEl && roadmapTooltipEl.parentNode) return roadmapTooltipEl;
  const el = document.createElement('div');
  el.id = 'roadmap-tooltip';
  el.className = 'roadmap-tooltip';
  el.setAttribute('role', 'tooltip');
  el.hidden = true;
  document.body.appendChild(el);
  roadmapTooltipEl = el;
  return el;
}

function showRoadmapTooltip(subject, lines) {
  if (!subject || !lines) { hideRoadmapTooltip(); return; }
  const el = roadmapTip();
  el.innerHTML = '';
  lines.forEach((line, i) => {
    const row = document.createElement('div');
    row.className = i === 0 ? 'roadmap-tip-title' : 'roadmap-tip-meta';
    // Metadata only — textContent, so a title can never inject markup.
    row.textContent = line;
    el.appendChild(row);
  });
  el.hidden = false;
  const r = subject.getBoundingClientRect();
  const winW = window.innerWidth || document.documentElement.clientWidth;
  const gap = roadmapTooltipGap();
  let left = r.left + r.width / 2 - el.offsetWidth / 2;
  left = Math.max(gap, Math.min(left, winW - el.offsetWidth - gap));
  let top = r.top - el.offsetHeight - gap;
  if (top < gap) top = r.bottom + gap;
  // Placed in px because the numbers come from getBoundingClientRect; the tooltip
  // box itself is sized in rem by the sheet.
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
  roadmapTipSubject = subject;
}

function hideRoadmapTooltip() {
  if (roadmapTooltipEl && !roadmapTooltipEl.hidden) roadmapTooltipEl.hidden = true;
  roadmapTipSubject = null;
}

/** Full title + section + difficulty + memory state + star flag. No preview —
 *  the tooltip is the only place a cell's title appears at all. The section comes
 *  from the question, not a data attribute (matrix cells carry rmb/rmr/rmc, not a
 *  twig name). `⭐ Important` stays glyphed: it is tooltip text, outside the cell. */
function roadmapCellTipLines(cell) {
  const q = getQuestionById(cell.dataset.rmq);
  if (!q) return null;
  const mem = detailMemorySliderValueForId(q.id);
  const lines = [
    q.title,
    `${q.section} · ${DIFFICULTY_LABELS[q.difficulty] || q.difficulty} · ${MEMORY_LABELS[mem]}`,
  ];
  // Tooltip text, outside the cell, so the star stays a glyph here.
  if (q.star) lines.push('⭐ Important');
  return lines;
}

// ── Roadmap interaction ──────────────────────────────────────────
function onRoadmapMatrixClick(e) {
  const cell = e.target && e.target.closest ? e.target.closest('.rm-cell') : null;
  if (!cell) return;
  const id = cell.dataset.rmq;
  if (!id) return;
  // A modified click is the browser's: the anchor's own href does the work, so
  // ⌘/Ctrl-click still opens the question in a new tab.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  hideRoadmapTooltip();
  selectQuestion(id);
}

/**
 * Grid neighbour for a ragged matrix, driven by data-rmr (global row) and
 * data-rmc (column within that row). Left/Right stay inside a row; Home/End land
 * on the row's real first/last cell; Up/Down move to the neighbouring row keeping
 * the column, but CLAMP to that row's last cell when it is shorter — so from a
 * wide row's column 20, Down lands on the last cell of a 6-cell row rather than
 * falling off. The row arrays come from roadmapRows in emit order, so movement
 * always matches the aria-label positions.
 */
function roadmapAdjacentCell(cell, key) {
  if (!cell) return null;
  const r = parseInt(cell.dataset.rmr, 10);
  const c = parseInt(cell.dataset.rmc, 10);
  if (Number.isNaN(r) || Number.isNaN(c)) return null;
  const row = roadmapRows[r];
  if (!row || !row.length) return null;
  if (key === 'Home') return row[0];
  if (key === 'End') return row[row.length - 1];
  if (key === 'ArrowRight') return row[Math.min(c + 1, row.length - 1)];
  if (key === 'ArrowLeft') return row[Math.max(c - 1, 0)];
  const step = key === 'ArrowDown' ? 1 : -1;
  const target = roadmapRows[r + step];
  // At the top of the first row / bottom of the last: no move, focus stays.
  if (!target || !target.length) return null;
  return target[Math.min(c, target.length - 1)];
}

function onRoadmapGridKeyDown(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const cell = e.target && e.target.closest ? e.target.closest('.rm-cell') : null;
  if (!cell) return;
  // Enter is left to the browser: it activates the anchor, which is the cell's
  // real purpose (and gives hash routing, so ⌘-click semantics match).
  if (e.key === 'Enter') return;
  if (e.key === ' ') {
    // Swallow it: the reveal cover belongs to the question view this mode hides.
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(e.key) === -1) return;
  e.preventDefault();
  // The document-level feed shortcuts are ArrowUp/ArrowDown; while
  // the matrix has the keyboard, arrows must not move that selection as well.
  e.stopPropagation();
  roadmapFocusCell(roadmapAdjacentCell(cell, e.key));
}

function onRoadmapCellPointer(e) {
  const cell = e.target && e.target.closest ? e.target.closest('.rm-cell') : null;
  if (!cell) { hideRoadmapTooltip(); return; }
  if (cell === roadmapTipSubject) return;
  showRoadmapTooltip(cell, roadmapCellTipLines(cell));
}

function onRoadmapCellLeave(e) {
  const cell = e.target && e.target.closest ? e.target.closest('.rm-cell') : null;
  if (!cell) return;
  const to = e.relatedTarget;
  if (to && to.closest && to.closest('.rm-cell') === cell) return;
  hideRoadmapTooltip();
}

function roadmapJumpToCurrent() {
  const q = roadmapCurrentQuestion();
  if (!q) return;
  roadmapShowRow(q.type, q.section);
}

function initializeRoadmap() {
  const pane = document.getElementById('detail-roadmap');
  if (!pane) return;
  const host = roadmapMatrixHost();
  if (!host) return;

  host.addEventListener('click', onRoadmapMatrixClick);
  host.addEventListener('keydown', onRoadmapGridKeyDown);
  // Tooltip on hover *and* on focus: the pointer and the keyboard must see the
  // same metadata, and the cells carry none of it visibly.
  host.addEventListener('mouseover', onRoadmapCellPointer);
  host.addEventListener('mouseout', onRoadmapCellLeave);
  host.addEventListener('focusin', onRoadmapCellPointer);
  host.addEventListener('focusout', onRoadmapCellLeave);
  // The tooltip is placed against the cell's viewport rect, so it has to go when
  // the pane scrolls under it. (No trunk listeners: the trunk is gone; the block
  // and row heads are reached by the sidebar / Jump, and topic tabs by their own
  // handlers, so the matrix host needs only cell events.)
  pane.addEventListener('scroll', hideRoadmapTooltip, { passive: true });
}

/** Light the word for the slider's current step (`.is-active` in style.css);
 *  `step` null lights none. */
function syncMemoryStepLabels(selector, step) {
  document.querySelectorAll(selector).forEach(lbl => {
    lbl.classList.toggle('is-active', step !== null && lbl.dataset.step === String(step));
  });
}

/** The detail header's memory slider (#detail-memory-range) and its labels. */
function updateRatingButtons(id) {
  const v = detailMemorySliderValueForId(id);
  const range = document.getElementById('detail-memory-range');
  if (range) {
    range.value = String(v);
    range.setAttribute('aria-valuenow', String(v));
    range.setAttribute('aria-valuetext', detailMemorySliderAriaValuetext(id, v));
  }
  syncMemoryStepLabels('.memory-range-labels .memory-range-lbl', id ? v : null);
}

function setRating(id, rating) {
  const current = getRating(id);
  if (current === rating) {
    // Toggle off
    delete state.ratings[id];
  } else {
    state.ratings[id] = rating;
  }
  saveRatings();
  updateRatingButtons(id);
  renderList();
}

/**
 * Detail range: ordinal 0 unseen … 3 know (aligned with sidebar memory chips).
 * THE source of truth for the 4-level memory value — feed gem class, status
 * phrase, slider position, ARIA text and roadmap fill all derive from it, so
 * they can never disagree. Rating-first: an explicit `know|shaky|review` in
 * `state.ratings` is the user changing the level and ALWAYS wins (3|2|1).
 * The absence of a rating resolves to 0 "Unseen"; `state.seen` is irrelevant
 * to the value (opening a question is not a rating, and a stored rating is
 * never hidden by a missing seen entry). Notch 1 ("Forgot") is therefore
 * reachable only through a deliberate rating (slider, 1/2/3 keys, or stored
 * `review` data). `state.seen` still drives other surfaces that read it
 * directly: the unseen filter, the unseen chip count, the section % bar and
 * the feed card's opened/unseen styling.
 */
function detailMemorySliderValueForId(id) {
  if (!id) return 0;
  const v = getSliderValueFromStatus(getRating(id));
  return v === null ? 0 : v; // no rating (or an unmapped value) → Unseen
}

/** `aria-valuetext` for the detail range: the shared label for the ordinal. Notch 1
 *  now only ever means an explicit "Forgot" rating, so there is no seen-unrated case here. */
function detailMemorySliderAriaValuetext(id, sliderValue) {
  if (!id) return 'Unseen';
  const labels = MEMORY_LABELS;
  return labels[sliderValue] || 'Unseen';
}

/**
 * Apply memory level from the detail range (absolute, not toggle).
 * 0 = unseen (`applyUnseenMemoryState`); 1–3 = review / shaky / know + seen.
 */
function applyDetailMemoryRange(id, rawValue) {
  if (!id) return;
  const v = normalizeMemorySliderValue(rawValue);
  if (v === null) return;
  if (v === 0) {
    applyUnseenMemoryState(id);
  } else {
    applyRatedMemoryFromSliderValue(id, v);
  }
  saveRatings();
  saveSeen();
  updateRatingButtons(id);
  renderList();
  renderMainPanel();
}

// ── Navigation ─────────────────────────────────────────────────
function navigateList(direction) {
  if (state.notesSelected) {
    stepNote(direction, true);
    return;
  }
  const filtered = getSortedFeedQuestions();
  if (filtered.length === 0) return;
  let idx = filtered.findIndex(q => q.id === state.selectedId);
  if (idx === -1) {
    idx = direction === 1 ? 0 : filtered.length - 1;
  } else {
    idx = (idx + direction + filtered.length) % filtered.length;
  }
  selectQuestion(filtered[idx].id);
}

function onTopicChange(value) {
  state.activeTab = value;
  syncTopicTabsActive(value);
  clearNotesSelection();
  
  state.activeFeedSection = null;
  clearFeedSectionPin();
  state.selectedId = null;
  state.cardRevealed = false;
  pushURLState();
  renderList();
  renderMainPanel(null);
  // A tab switch keeps roadmap mode and shows that topic's block from its head
  // (all four blocks are on screen, so a tab click lands on that topic's block
  // rather than resetting to the top of the pane).
  if (state.showRoadmap) roadmapShowBlock(value);
}

// ── URL state ──────────────────────────────────────────────────
function pushURLState() {
  const params = new URLSearchParams();
  params.set('tab', state.activeTab);
  if (state.notesSelected) {
    if (state.activeNoteId) params.set('note', state.activeNoteId);
    else params.set('notes', '');
  } else if (state.selectedId) {
    params.set('q', state.selectedId);
  }
  // `notes` is a bare flag: `#tab=<topic>&notes`, not `notes=`.
  const qs = params.toString().replace(/(^|&)notes=(?=&|$)/, '$1notes');
  history.replaceState(null, '', qs ? '#' + qs : location.pathname);
}

/**
 * Deep links into an already-open tab: pasting `#tab=system-design&q=sd-75`
 * (or the short `#sd-75`) onto a loaded page is a same-document navigation,
 * and without this listener nothing re-renders. No feedback loop: every URL
 * write goes through pushURLState's history.replaceState, which — unlike a
 * user navigation — never fires `hashchange`.
 */
function initializeHashRouting() {
  window.addEventListener('hashchange', () => {
    const prevTab = state.activeTab;
    const prevSelected = state.selectedId;
    const prevNotes = state.notesSelected;
    const prevNoteId = state.activeNoteId;
    restoreStateFromURL();

    // A no-op hash (the same target, or an unknown id / topic) is rewritten to
    // the canonical form of what is on screen instead of being left as typed.
    if (state.notesSelected) {
      const id = state.activeNoteId;
      if (prevNotes && prevNoteId === id && state.activeTab === prevTab) {
        pushURLState();
        return;
      }
      if (id) openNote(id);
      else selectNotesSection();
      return;
    }
    if (prevNotes) {
      // Leaving a note for a question / topic hash.
      const target = state.selectedId ? getQuestionById(state.selectedId) : null;
      if (target) selectQuestion(target.id);
      else onTopicChange(state.activeTab);
      return;
    }

    const target = state.selectedId ? getQuestionById(state.selectedId) : null;
    if (target) {
      if (target.id === prevSelected && state.activeTab === prevTab) {
        pushURLState();
        return;
      }
      // Re-runs renderList/renderMainPanel and canonicalises the hash
      // (e.g. `#sd-75` → `#tab=system-design&q=sd-75`).
      selectQuestion(target.id);
      return;
    }
    if (!prevSelected && state.activeTab === prevTab) {
      pushURLState();
      return;
    }
    // Hash points at a topic with no (valid) question: mirror a tab click.
    onTopicChange(state.activeTab);
  });
}

// ── History navigation (keyboard ← / →) ───────────────────────
function historyBack() {
  if (state.historyIdx <= 0) return;
  state.historyIdx--;
  state._historyNav = true;
  selectQuestion(state.history[state.historyIdx]);
}

function historyForward() {
  if (state.historyIdx >= state.history.length - 1) return;
  state.historyIdx++;
  state._historyNav = true;
  selectQuestion(state.history[state.historyIdx]);
}

// ‹ › in the question header: neighbours in the feed's sorted order, no wrap.
// Disabled at the ends and when the open question is not in the current feed.
function updateQuestionStepButtons() {
  const prevBtn = document.getElementById('q-prev');
  const nextBtn = document.getElementById('q-next');
  const feedQs = getSortedFeedQuestions();
  const idx = feedQs.findIndex(q => q.id === state.selectedId);
  if (prevBtn) prevBtn.disabled = idx <= 0;
  if (nextBtn) nextBtn.disabled = idx === -1 || idx >= feedQs.length - 1;
}

/** Opens the feed neighbour through selectQuestion, the same path a feed click takes. */
function stepQuestion(delta) {
  const feedQs = getSortedFeedQuestions();
  const idx = feedQs.findIndex(q => q.id === state.selectedId);
  if (idx === -1) return;
  const next = feedQs[idx + delta];
  if (next) selectQuestion(next.id);
}

// ── Command palette (⌘⇧F / Ctrl+Shift+F; ⌘E / Ctrl+E kept) ────
let cmdPaletteOpen = false;
/** Render entries: { q, direct, score, titleHtml, snippetHtml, groupLabel } */
let cmdResultsList = [];
let cmdRowEls = [];
let cmdSelectedIdx = 0;
let cmdInvalidOperator = null;
let cmdReturnFocus = null;
/** Active #/@ completion context computed on the last filter pass, or null. */
let cmdSuggestCtx = null;

/** Cap for visible palette rows (direct hits first, body hits fill the rest). */
const CMD_RESULT_LIMIT = 20;
const CMD_RECENT_LIMIT = 5;
const CMD_MAX_POSTINGS_PER_TERM = 400;
const CMD_SNIPPET_WINDOW = 100;
const CMD_NOTE_LIMIT = 5;

function cmdIsMacPlatform() {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  if (!nav) return false;
  return /Mac|iPhone|iPad|iPod/.test(`${nav.platform || ''} ${nav.userAgent || ''}`);
}
const CMD_IS_MAC = cmdIsMacPlatform();

/**
 * Per-word in-order matcher. The query is split on whitespace and EVERY
 * non-empty token must occur as a CONTIGUOUS, case-insensitive substring of
 * the text, each token starting no earlier than the end of the previous one
 * (in-order, non-overlapping). Scattered characters inside a token never
 * match, so "sreq" finds nothing in "search request", while "staff plat"
 * finds "Staff / Platform" and "ping hm" does not match what "hm ping" does.
 * Returns { score, positions } or null. The score keeps the old direct-hit
 * scale — 100 + (query length × 2) − min(first-token index, 20) — and
 * subtracts min(total gap, 20), the characters the matched words spent
 * apart, so adjacent words outrank far-apart ones without reordering whole
 * tiers; cmdScoreDirect's field weights (title › section = tags › id) and
 * the body tier are therefore untouched. positions index every matched token
 * into `text` so callers can wrap them in <mark class="cmd-mark"> (escape
 * first!).
 */
function cmdFuzzyScore(text, pattern) {
  const t = String(text);
  const p = String(pattern);
  if (!t || !p) return null;
  const tl = t.toLowerCase();
  const pl = p.toLowerCase();
  const tokens = pl.split(/\s+/).filter(Boolean);
  if (!tokens.length) return null;
  const positions = [];
  let firstAt = 0;
  let gap = 0;
  let next = 0;
  for (let k = 0; k < tokens.length; k++) {
    const tok = tokens[k];
    const at = tl.indexOf(tok, next);
    if (at === -1) return null;
    if (k === 0) firstAt = at;
    else gap += at - next;
    for (let i = 0; i < tok.length; i++) positions.push(at + i);
    next = at + tok.length;
  }
  return {
    score: 100 + pl.length * 2 - Math.min(firstAt, 20) - Math.min(gap, 20),
    positions,
  };
}

/** Escape `text`, then wrap the given character indices in <mark class="cmd-mark">. */
function cmdHighlightHtml(text, positions) {
  const s = String(text);
  if (!positions || !positions.length) return escapeHtml(s);
  const marked = new Set(positions.filter(i => i >= 0 && i < s.length));
  let html = '';
  let open = false;
  for (let i = 0; i < s.length; i++) {
    const hit = marked.has(i);
    if (hit && !open) { html += '<mark class="cmd-mark">'; open = true; }
    if (!hit && open) { html += '</mark>'; open = false; }
    html += escapeHtml(s[i]);
  }
  if (open) html += '</mark>';
  return html;
}

// ── Palette search structures (built once at load) ─────────────
let cmdSearchStructuresBuilt = false;
const cmdKnownTags = new Set();
const cmdSectionsByNorm = new Map(); // normalized name → canonical section
let cmdBodyFields = [];              // { questionId, fieldKey, sectionLabel, text, q }
let cmdPostings = new Map();         // lowercase term → flat [fieldRef, offset, …]
let cmdBodyIndexBuildMs = 0;
let cmdTagCounts = new Map();        // lowercase tag → { name, count }
let cmdSectionCounts = new Map();    // normalized section → { name, count }

function cmdNormalizeSectionName(s) {
  return String(s).toLowerCase().replace(/\s+/g, '');
}

/** Markdown → plain searchable text (fenced code incl. mermaid is dropped). */
function cmdCleanBodyText(md) {
  return String(md)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`|>~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCmdSearchStructures() {
  const src = questions.length ? questions : QuestionDB.all();
  cmdKnownTags.clear();
  cmdSectionsByNorm.clear();
  cmdTagCounts = new Map();
  cmdSectionCounts = new Map();
  src.forEach(q => {
    (q.tags || []).forEach(tag => {
      const name = String(tag);
      const key = name.toLowerCase();
      cmdKnownTags.add(key);
      const info = cmdTagCounts.get(key) || { name, count: 0 };
      info.count++;
      cmdTagCounts.set(key, info);
    });
    const norm = cmdNormalizeSectionName(q.section);
    if (norm) {
      if (!cmdSectionsByNorm.has(norm)) cmdSectionsByNorm.set(norm, q.section);
      const info = cmdSectionCounts.get(norm) || { name: q.section, count: 0 };
      info.count++;
      cmdSectionCounts.set(norm, info);
    }
  });
  cmdBodyFields = [];
  cmdPostings = new Map();
  const t0 = performance.now();
  src.forEach(q => {
    const values = collectDetailValues(q);
    Object.keys(values).forEach(fieldKey => {
      const cleaned = cmdCleanBodyText(values[fieldKey]);
      if (!cleaned) return;
      const ref = cmdBodyFields.length;
      cmdBodyFields.push({
        questionId: q.id,
        fieldKey,
        sectionLabel: detailSectionMeta(q.type, fieldKey).label,
        text: cleaned,
        q,
      });
      const lower = cleaned.toLowerCase();
      const re = /[a-z0-9]+[+#]*/g;
      let m;
      while ((m = re.exec(lower))) {
        let list = cmdPostings.get(m[0]);
        if (!list) { list = []; cmdPostings.set(m[0], list); }
        if (list.length < CMD_MAX_POSTINGS_PER_TERM * 2) list.push(ref, m.index);
      }
    });
  });
  cmdBodyIndexBuildMs = performance.now() - t0;
  cmdSearchStructuresBuilt = true;
  try {
    window.__cmdBodyIndexBuildMs = Math.round(cmdBodyIndexBuildMs * 100) / 100;
    window.__cmdBodyStats = { fields: cmdBodyFields.length, terms: cmdPostings.size };
  } catch (e) {}
}

/**
 * Split raw input into free text + `#tag` / `@section` operators.
 * `@` consumes following plain tokens until a known section matches, so
 * quoted-space names work: `@staff / platform` and `@arrays & strings`.
 */
function parseCmdQuery(raw) {
  const parsed = { free: [], tags: [], section: null, invalid: [] };
  const tokens = raw.split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok[0] === '#') {
      const name = tok.slice(1).toLowerCase();
      if (name && cmdKnownTags.has(name)) parsed.tags.push(name);
      else parsed.invalid.push(tok);
      continue;
    }
    if (tok[0] === '@') {
      if (parsed.section) { parsed.invalid.push(tok); continue; }
      const parts = [tok.slice(1)];
      let canon = cmdSectionsByNorm.get(cmdNormalizeSectionName(parts[0]));
      let consumed = i;
      if (!canon) {
        for (let j = i + 1; j < tokens.length && !/^[#@]/.test(tokens[j]); j++) {
          parts.push(tokens[j]);
          canon = cmdSectionsByNorm.get(cmdNormalizeSectionName(parts.join(' ')));
          if (canon) { consumed = j; break; }
        }
      }
      if (canon) {
        parsed.section = canon;
        i = consumed;
      } else {
        parsed.invalid.push(tok);
      }
      continue;
    }
    parsed.free.push(tok);
  }
  return parsed;
}

/**
 * Direct-field score. Weight: title › section › tags › type/id/num.
 * Returns { score, titlePositions } or null when nothing direct matched.
 */
function cmdScoreDirect(q, freeText) {
  const title = cmdFuzzyScore(q.title, freeText);
  const section = cmdFuzzyScore(q.section, freeText);
  let tag = null;
  for (const rawTag of q.tags || []) {
    const c = cmdFuzzyScore(rawTag, freeText);
    if (c && (!tag || c.score > tag.score)) tag = c;
  }
  const ident = cmdFuzzyScore(`${q.type} ${q.id} ${q.num ?? ''}`, freeText);
  const score = 3 * (title ? title.score : 0)
    + 2 * (section ? section.score : 0)
    + 2 * (tag ? tag.score : 0)
    + 1.25 * (ident ? ident.score : 0);
  if (!score) return null;
  return { score, titlePositions: title ? title.positions : null };
}

/** Body hits: every query term must occur in the same indexed field. */
function cmdBodyMatches(terms, accept) {
  const hits = [];
  if (!terms.length) return hits;
  const lists = [];
  for (const term of terms) {
    const list = cmdPostings.get(term);
    if (!list || !list.length) return hits;
    lists.push(list);
  }
  lists.sort((a, b) => a.length - b.length);
  let merged = new Map(); // fieldRef → offsets array (one per term)
  for (let k = 0; k < lists.length; k++) {
    const best = new Map(); // fieldRef → min offset for this term
    const list = lists[k];
    for (let i = 0; i < list.length; i += 2) {
      const ref = list[i];
      const off = list[i + 1];
      if (!best.has(ref) || off < best.get(ref)) best.set(ref, off);
    }
    const next = new Map();
    if (k === 0) {
      best.forEach((off, ref) => next.set(ref, [off]));
    } else {
      best.forEach((off, ref) => {
        const acc = merged.get(ref);
        if (acc) {
          acc.push(off);
          next.set(ref, acc);
        }
      });
    }
    merged = next;
    if (!merged.size) return hits;
  }
  merged.forEach((offsets, ref) => {
    const entry = cmdBodyFields[ref];
    if (!entry || !accept(entry.q)) return;
    let min = offsets[0];
    let max = offsets[0];
    offsets.forEach(o => { if (o < min) min = o; if (o > max) max = o; });
    hits.push({
      q: entry.q,
      entry,
      centerOffset: min,
      score: 25 + (terms.length > 1 && max - min < 80 ? 12 : 0),
    });
  });
  return hits;
}

/** ~100 chars centred on the match, terms wrapped in cmd-mark. Safe HTML. */
function cmdSnippetInnerHtml(entry, centerOffset, terms) {
  const text = entry.text;
  let start = Math.max(0, centerOffset - 45);
  if (start + CMD_SNIPPET_WINDOW > text.length) {
    start = Math.max(0, text.length - CMD_SNIPPET_WINDOW);
  }
  const end = Math.min(text.length, start + CMD_SNIPPET_WINDOW);
  const piece = text.slice(start, end);
  const lower = piece.toLowerCase();
  let re = null;
  try {
    re = new RegExp(terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  } catch (e) {}
  let body = '';
  let last = 0;
  if (re) {
    let m;
    while ((m = re.exec(lower))) {
      const len = m[0].length || 1;
      if (m.index < last) continue;
      if (m.index > last) body += escapeHtml(piece.slice(last, m.index));
      body += `<mark class="cmd-mark">${escapeHtml(piece.slice(m.index, m.index + len))}</mark>`;
      last = m.index + len;
    }
  }
  body += escapeHtml(piece.slice(last));
  const pre = start > 0 ? '…' : '';
  const post = end < text.length ? '…' : '';
  return `${escapeHtml(entry.sectionLabel)}: ${pre}${body}${post}`;
}

/** Empty input: last 5 distinct history entries, else 5 starred questions. */
function cmdEmptyEntries() {
  const recent = [];
  const used = new Set();
  for (let i = state.history.length - 1; i >= 0 && recent.length < CMD_RECENT_LIMIT; i--) {
    const id = state.history[i];
    if (used.has(id)) continue;
    const q = getQuestionById(id);
    if (q) { used.add(id); recent.push(q); }
  }
  let list = recent;
  let label = 'Recently opened';
  if (!list.length) {
    list = sortQuestionsByImportanceDifficulty(questions.filter(q => q.star)).slice(0, CMD_RECENT_LIMIT);
    label = 'Starred';
  }
  return list.map((q, i) => ({
    q,
    direct: true,
    score: 1,
    titleHtml: escapeHtml(q.title),
    snippetHtml: null,
    groupLabel: i === 0 ? label : null,
  }));
}

// ── Palette autocomplete (#tag / @section) ─────────────────────

/**
 * When the token at the caret starts with # or @ and does not yet resolve to
 * a canonical name, the palette offers completions instead of question rows.
 * Returns { kind, partial, start, end } (token span inside `raw`) or null.
 * This is also what keeps a valid prefix like `#te` from being reported as an
 * invalid filter while the user is still typing it.
 * The `@` branch follows the same absorb-following-plain-tokens rule
 * parseCmdQuery uses for sections, so a partial carrying " / " keeps
 * completing: `@staff /` and `@staff / p` still name "Staff / Platform".
 * The `#` branch stays a single token because parseCmdQuery never absorbs
 * anything after a tag.
 */
function cmdSuggestContext(raw, caret) {
  if (!raw || caret < 0 || caret > raw.length) return null;
  const m = /(@([^\s#@]*(?:\s+[^\s#@]+)*)|#([^\s#@]*))$/.exec(raw.slice(0, caret));
  if (!m) return null;
  const isTag = m[1][0] === '#';
  const partial = (isTag ? m[3] : m[2]).toLowerCase();
  const kind = isTag ? 'tag' : 'section';
  if (partial) {
    const resolved = kind === 'tag'
      ? cmdKnownTags.has(partial)
      : cmdSectionsByNorm.has(cmdNormalizeSectionName(partial));
    if (resolved) return null;
  }
  return { kind, partial, start: caret - m[1].length, end: caret };
}

/**
 * Completion rows for the suggest context. Source set is global (every tag /
 * section across all 357 questions, not the topic-scoped sidebar lists),
 * ranked by the same per-word in-order scorer (cmdFuzzyScore), bounded by
 * CMD_RESULT_LIMIT, ordered by usage count when the token is still bare.
 * Already-present operators are excluded so `#cache #c` cannot offer a second
 * `#cache`.
 */
function cmdSuggestEntries(ctx, remainingQuery) {
  const parsed = parseCmdQuery(String(remainingQuery).trim());
  const isTag = ctx.kind === 'tag';
  const usedTags = new Set(parsed.tags);
  const usedSection = parsed.section ? cmdNormalizeSectionName(parsed.section) : null;
  const out = [];
  const consider = (name, count, skip) => {
    if (skip) return;
    if (ctx.partial) {
      const s = cmdFuzzyScore(name, ctx.partial);
      if (s) out.push({ name, count, score: s.score, html: cmdHighlightHtml(name, s.positions) });
    } else {
      out.push({ name, count, score: 0, html: escapeHtml(name) });
    }
  };
  if (isTag) {
    cmdTagCounts.forEach((info, key) => consider(info.name, info.count, usedTags.has(key)));
  } else {
    cmdSectionCounts.forEach((info, key) => consider(info.name, info.count, key === usedSection));
  }
  out.sort(ctx.partial
    ? (a, b) => b.score - a.score || b.count - a.count || String(a.name).localeCompare(String(b.name))
    : (a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name)));
  return out.slice(0, CMD_RESULT_LIMIT).map((c, i) => ({
    q: null,
    direct: false,
    score: c.score,
    suggest: { kind: ctx.kind, name: c.name, count: c.count },
    titleHtml: c.html,
    snippetHtml: null,
    groupLabel: i === 0 ? (isTag ? 'Tags' : 'Sections') : null,
  }));
}

/** Accept the highlighted completion: rewrite the token, keep focus typing. */
function acceptCmdSuggestion() {
  const ctx = cmdSuggestCtx;
  const entry = ctx ? cmdResultsList[cmdSelectedIdx] : null;
  const input = document.getElementById('cmd-input');
  if (!entry || !entry.suggest || !input) return false;
  const sigil = entry.suggest.kind === 'tag' ? '#' : '@';
  const text = sigil + entry.suggest.name + ' ';
  const before = input.value.slice(0, ctx.start);
  const after = input.value.slice(ctx.end);
  input.value = before + text + after;
  const caret = (before + text).length;
  input.focus();
  try { input.setSelectionRange(caret, caret); } catch (e) {}
  filterCmdPalette(input.value);
  return true;
}

/**
 * Query → render entries. Tier 1 is direct field hits (title/section/tags/id);
 * tier 2 is body-only hits. A body hit can never outrank a direct hit for the
 * same query and never duplicates the same question. Both tiers are cut at
 * CMD_RESULT_LIMIT total visible rows.
 */
function getCmdPaletteMatches(query) {
  if (!cmdSearchStructuresBuilt) buildCmdSearchStructures();
  const trimmed = String(query).trim();
  if (!trimmed) {
    // Empty query: the recent tier (starred fallback) under its own group
    // label — not the unlabelled operator-browse block below, which is only
    // meaningful once a #/@ filter is actually in place.
    cmdInvalidOperator = null;
    return cmdEmptyEntries();
  }
  const parsed = parseCmdQuery(trimmed);
  cmdInvalidOperator = parsed.invalid.length ? parsed.invalid[0] : null;
  if (cmdInvalidOperator) return [];
  const src = questions.length ? questions : QuestionDB.all();
  const sectionNorm = parsed.section ? cmdNormalizeSectionName(parsed.section) : null;
  const accept = q => {
    if (sectionNorm && cmdNormalizeSectionName(q.section) !== sectionNorm) return false;
    if (parsed.tags.length) {
      const tags = (q.tags || []).map(t => String(t).toLowerCase());
      if (!parsed.tags.every(t => tags.indexOf(t) !== -1)) return false;
    }
    return true;
  };
  const freeText = parsed.free.join(' ');
  if (!freeText) {
    // Operator-only browse: importance/difficulty order, no scoring involved.
    return src
      .filter(accept)
      .sort(compareQuestionsImportanceDifficulty)
      .slice(0, CMD_RESULT_LIMIT)
      .map(q => ({
        q,
        direct: true,
        score: 1,
        titleHtml: escapeHtml(q.title),
        snippetHtml: null,
        groupLabel: null,
      }));
  }
  const direct = [];
  const directIds = new Set();
  src.forEach(q => {
    if (!accept(q)) return;
    const scored = cmdScoreDirect(q, freeText);
    if (!scored) return;
    directIds.add(q.id);
    direct.push({
      q,
      direct: true,
      score: scored.score,
      titleHtml: cmdHighlightHtml(q.title, scored.titlePositions),
      snippetHtml: null,
      groupLabel: null,
    });
  });
  direct.sort((a, b) => b.score - a.score || compareQuestionsImportanceDifficulty(a.q, b.q));
  const terms = (freeText.toLowerCase().match(/[a-z0-9]+[+#]*/g) || []).slice(0, 6);
  const bodyHits = cmdBodyMatches(terms, q => !directIds.has(q.id) && accept(q));
  bodyHits.sort((a, b) => b.score - a.score || compareQuestionsImportanceDifficulty(a.q, b.q));
  // Concept-note sections: no tags or sections of their own, so any #/@
  // operator excludes them. They take up to CMD_NOTE_LIMIT rows after the
  // direct question hits and before the body-only question hits.
  const noteEntries = parsed.tags.length || parsed.section
    ? []
    : cmdNoteMatches(freeText, terms).slice(0, CMD_NOTE_LIMIT);
  if (noteEntries.length) noteEntries[0].groupLabel = 'Notes';
  const bodyEntries = bodyHits
    .slice(0, CMD_RESULT_LIMIT)
    .map((hit, i) => ({
      q: hit.q,
      direct: false,
      score: hit.score,
      titleHtml: escapeHtml(hit.q.title),
      snippetHtml: cmdSnippetInnerHtml(hit.entry, hit.centerOffset, terms),
      groupLabel: i === 0 ? 'In answers' : null,
    }));
  return direct.slice(0, CMD_RESULT_LIMIT - noteEntries.length)
    .concat(noteEntries, bodyEntries)
    .slice(0, CMD_RESULT_LIMIT);
}

function renderCmdResults() {
  const container = document.getElementById('cmd-results');
  if (!container) return;
  container.innerHTML = '';
  cmdRowEls = [];
  const frag = document.createDocumentFragment();
  // Each label and its rows share one .cmd-group, so the phone sheet can run the
  // list bottom to top (best match nearest the input) and keep labels on their group.
  let target = frag;
  const addGroupLabel = text => {
    const group = document.createElement('div');
    group.className = 'cmd-group';
    const label = document.createElement('div');
    label.className = 'cmd-group-label';
    label.textContent = text;
    group.appendChild(label);
    frag.appendChild(group);
    target = group;
  };
  if (cmdInvalidOperator) {
    // An unresolvable #/@ operator is a broken FILTER, not a title typo: it
    // replaces the whole list with this banner so the two read differently.
    addGroupLabel(`Unknown filter "${cmdInvalidOperator}" — not a known #tag or @section`);
    const empty = document.createElement('div');
    empty.className = 'cmd-result-empty';
    empty.textContent = 'Remove or fix the filter to see results.';
    frag.appendChild(empty);
    container.appendChild(frag);
    syncCmdAria();
    return;
  }
  cmdResultsList.forEach((entry, i) => {
    if (entry.groupLabel) addGroupLabel(entry.groupLabel);
    if (entry.suggest) {
      // Autocomplete rows are plain pickable names, not feed cards.
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmd-suggest';
      btn.id = `cmd-opt-${i}`;
      btn.dataset.cmdIndex = String(i);
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');
      const sigil = entry.suggest.kind === 'tag' ? '#' : '@';
      btn.innerHTML = sigil + (entry.titleHtml || escapeHtml(entry.suggest.name));
      const count = document.createElement('span');
      count.className = 'cmd-row-tail';
      count.textContent = `${entry.suggest.count} question${entry.suggest.count === 1 ? '' : 's'}`;
      btn.appendChild(count);
      target.appendChild(btn);
      cmdRowEls.push(btn);
      return;
    }
    if (entry.note) {
      const noteRow = createCmdNoteRow(entry);
      noteRow.id = `cmd-opt-${i}`;
      noteRow.dataset.cmdIndex = String(i);
      noteRow.setAttribute('role', 'option');
      noteRow.setAttribute('aria-selected', 'false');
      target.appendChild(noteRow);
      cmdRowEls.push(noteRow);
      return;
    }
    const card = createFeedQuestionCard(entry.q);
    card.classList.add('cmd-result-item');
    // createFeedQuestionCard marks the current feed row with .selected; inside
    // the palette that class is reserved for the cursor only.
    card.classList.remove('selected');
    card.id = `cmd-opt-${i}`;
    card.dataset.cmdIndex = String(i);
    card.setAttribute('role', 'option');
    card.setAttribute('aria-selected', 'false');
    const titleEl = card.querySelector('.qcard-title');
    if (titleEl) titleEl.innerHTML = entry.titleHtml || titleHtml(entry.q.title);
    const footer = card.querySelector('.qcard-footer') || card.querySelector('.qcard-body');
    if (footer) {
      const tail = document.createElement('span');
      tail.className = 'cmd-row-tail';
      tail.textContent = `${entry.q.section} · ${entry.q.type}`;
      footer.appendChild(tail);
    }
    if (entry.snippetHtml) {
      const body = card.querySelector('.qcard-body') || card;
      const snip = document.createElement('div');
      snip.className = 'cmd-snippet';
      snip.innerHTML = entry.snippetHtml;
      body.appendChild(snip);
    }
    target.appendChild(card);
    cmdRowEls.push(card);
  });
  if (!cmdResultsList.length) {
    const empty = document.createElement('div');
    empty.className = 'cmd-result-empty';
    empty.textContent = 'No matching questions.';
    frag.appendChild(empty);
  }
  container.appendChild(frag);
  setCmdSelection(0);
}

function filterCmdPalette(query) {
  const t0 = performance.now();
  const input = document.getElementById('cmd-input');
  const caret = input && typeof input.selectionStart === 'number' ? input.selectionStart : query.length;
  cmdSuggestCtx = cmdSuggestContext(query, caret);
  if (cmdSuggestCtx) {
    const remaining = query.slice(0, cmdSuggestCtx.start) + ' ' + query.slice(cmdSuggestCtx.end);
    cmdResultsList = cmdSuggestEntries(cmdSuggestCtx, remaining);
    if (!cmdResultsList.length) {
      // Nothing at all matches the partial — let the invalid-filter banner speak.
      cmdSuggestCtx = null;
      cmdResultsList = getCmdPaletteMatches(query);
    } else {
      cmdInvalidOperator = null;
    }
  } else {
    cmdResultsList = getCmdPaletteMatches(query);
  }
  const tSearch = performance.now();
  cmdSelectedIdx = 0;
  renderCmdResults();
  const t2 = performance.now();
  try {
    window.__cmdLastQueryStats = {
      searchMs: Math.round((tSearch - t0) * 100) / 100,
      renderMs: Math.round((t2 - tSearch) * 100) / 100,
      totalMs: Math.round((t2 - t0) * 100) / 100,
      rows: cmdResultsList.length,
    };
  } catch (e) {}
}

/** Cursor moves toggle class/aria on existing rows — no list rebuild. */
function setCmdSelection(next) {
  const n = cmdRowEls.length;
  if (!n) {
    syncCmdAria();
    return;
  }
  const idx = ((next % n) + n) % n;
  const current = cmdRowEls[cmdSelectedIdx];
  if (idx === cmdSelectedIdx && current && current.classList.contains('selected')) {
    syncCmdAria();
    return;
  }
  if (current) {
    current.classList.remove('selected');
    current.setAttribute('aria-selected', 'false');
  }
  cmdSelectedIdx = idx;
  const row = cmdRowEls[idx];
  row.classList.add('selected');
  row.setAttribute('aria-selected', 'true');
  row.scrollIntoView({ block: 'nearest' });
  syncCmdAria();
}

function moveCmdSelection(delta) {
  if (!cmdRowEls.length) return;
  setCmdSelection(cmdSelectedIdx + delta);
}

/** Rows that fit in the visible list — the PageUp/PageDown step. */
function cmdPageRows() {
  const container = document.getElementById('cmd-results');
  const first = cmdRowEls[0];
  if (!container || !first || !first.offsetHeight) return 8;
  return Math.max(1, Math.floor(container.clientHeight / first.offsetHeight));
}

function syncCmdAria() {
  const input = document.getElementById('cmd-input');
  if (!input) return;
  const row = cmdRowEls[cmdSelectedIdx];
  if (row) input.setAttribute('aria-activedescendant', row.id);
  else input.removeAttribute('aria-activedescendant');
}

/** Each open bumps a sheet's generation, so a close that is still animating can tell it was superseded. */
function bumpSheetGeneration(el) {
  el.dataset.sheetGen = String(Number(el.dataset.sheetGen || 0) + 1);
}

/**
 * Run `done` when `el`'s closing animation `name` ends, or at once when no such
 * animation runs (desktop, prefers-reduced-motion, a hidden element). A timeout
 * backs up a lost animationend, and a reopen meanwhile cancels `done`.
 */
function afterSheetAnimation(el, name, done) {
  const running = el && getComputedStyle(el).animationName.split(',').map(s => s.trim()).includes(name);
  if (!running) { done(); return; }
  const gen = el.dataset.sheetGen;
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    el.removeEventListener('animationend', onEnd);
    clearTimeout(timer);
    if (el.dataset.sheetGen === gen) done();
  };
  const onEnd = e => { if (e.target === el && e.animationName === name) finish(); };
  el.addEventListener('animationend', onEnd);
  const timer = setTimeout(finish, 450);
}

function closeCmdPalette() {
  if (!cmdPaletteOpen) return;
  cmdPaletteOpen = false;
  const overlay = document.getElementById('cmd-overlay');
  const input = document.getElementById('cmd-input');
  const container = document.getElementById('cmd-results');
  const panel = document.getElementById('cmd-panel');
  const backdrop = overlay?.querySelector('.cmd-backdrop');
  panel?.classList.remove('sheet-open');
  panel?.classList.add('sheet-closing');
  backdrop?.classList.remove('scrim-in');
  backdrop?.classList.add('scrim-out');
  // Desktop and reduced motion have no closing animation, so this hides at once.
  afterSheetAnimation(panel, 'sheet-down', () => {
    overlay?.classList.add('hidden');
    overlay?.setAttribute('aria-hidden', 'true');
    panel?.classList.remove('sheet-closing');
    backdrop?.classList.remove('scrim-out');
  });
  if (input) {
    input.value = '';
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
    input.blur();
  }
  if (container) container.innerHTML = '';
  cmdResultsList = [];
  cmdRowEls = [];
  cmdSelectedIdx = 0;
  cmdInvalidOperator = null;
  const back = cmdReturnFocus;
  cmdReturnFocus = null;
  if (back && back !== document.body && document.contains(back) && typeof back.focus === 'function') {
    back.focus();
  }
  syncBottomNav();
}

function openCmdPalette() {
  const overlay = document.getElementById('cmd-overlay');
  const input = document.getElementById('cmd-input');
  const panel = document.getElementById('cmd-panel');
  const backdrop = overlay?.querySelector('.cmd-backdrop');
  if (!overlay || !input) return;
  cmdReturnFocus = document.activeElement;
  cmdPaletteOpen = true;
  overlay.classList.remove('hidden');
  overlay.setAttribute('aria-hidden', 'false');
  if (panel) {
    bumpSheetGeneration(panel); // a close still animating must not hide this open
    panel.classList.remove('sheet-closing');
    panel.classList.add('sheet-open');
  }
  if (backdrop) {
    backdrop.classList.remove('scrim-out');
    backdrop.classList.add('scrim-in');
  }
  cmdSelectedIdx = 0;
  filterCmdPalette('');
  // Focus is synchronous on purpose: the old requestAnimationFrame deferred it
  // by one frame (~1s measured on this throttled page), so typing right after
  // opening landed on document.body and was dropped.
  input.focus();
  input.select();
  input.setAttribute('aria-expanded', 'true');
  syncBottomNav();
}

function toggleCmdPalette() {
  if (cmdPaletteOpen) closeCmdPalette();
  else openCmdPalette();
}

function confirmCmdSelection() {
  if (!cmdPaletteOpen || !cmdResultsList.length) return;
  const entry = cmdResultsList[cmdSelectedIdx];
  if (entry && entry.note) {
    closeCmdPalette();
    openNote(entry.note.id, entry.sectionIdx);
    return;
  }
  if (!entry || entry.suggest || !entry.q) return;
  closeCmdPalette();
  selectQuestion(entry.q.id);
}

/** While open, keep Tab inside the overlay — aria-modal="true" promises this. */
function trapCmdFocus(backward) {
  const overlay = document.getElementById('cmd-overlay');
  if (!overlay) return;
  const focusables = Array.prototype.filter.call(
    overlay.querySelectorAll('input, button, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'),
    el => !el.disabled && el.getClientRects().length > 0
  );
  if (!focusables.length) return;
  const active = document.activeElement;
  let idx = focusables.indexOf(active);
  idx = idx === -1 ? 0 : (idx + (backward ? -1 : 1) + focusables.length) % focusables.length;
  focusables[idx].focus();
}

function wireCommandPalette() {
  const input = document.getElementById('cmd-input');
  const backdrop = document.querySelector('#cmd-overlay .cmd-backdrop');
  const container = document.getElementById('cmd-results');
  if (input) {
    input.addEventListener('input', e => filterCmdPalette(e.target.value));
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    if (container) input.setAttribute('aria-controls', container.id);
    input.setAttribute('aria-expanded', 'false');
  }
  if (container) {
    // One capture-phase listener owns all row mouse input: stopPropagation()
    // during capture means the click never reaches the row's own
    // createFeedQuestionCard click handler → exactly one commit per click.
    container.addEventListener('mousedown', e => {
      if (e.target && e.target.closest && e.target.closest('.cmd-result-item, .cmd-suggest')) e.preventDefault();
    }, true);
    container.addEventListener('click', e => {
      const row = e.target && e.target.closest ? e.target.closest('.cmd-result-item, .cmd-suggest') : null;
      if (!row || !container.contains(row)) return;
      e.preventDefault();
      e.stopPropagation();
      const idx = Number(row.dataset.cmdIndex);
      if (!Number.isFinite(idx)) return;
      const entry = cmdResultsList[idx];
      setCmdSelection(idx);
      if (entry && entry.suggest) {
        // Click accepts the completion — same path as Enter/Tab.
        acceptCmdSuggestion();
        return;
      }
      confirmCmdSelection();
    }, true);
    // Hover moves the cursor (commit stays Enter/click-only).
    container.addEventListener('mouseover', e => {
      const row = e.target && e.target.closest ? e.target.closest('.cmd-result-item, .cmd-suggest') : null;
      if (!row || row === cmdRowEls[cmdSelectedIdx]) return;
      const idx = Number(row.dataset.cmdIndex);
      if (Number.isFinite(idx)) setCmdSelection(idx);
    });
  }
  if (backdrop) {
    backdrop.addEventListener('click', () => closeCmdPalette());
  }
}

/** Every on-screen palette key chip (the topbar's #cmd-kbd-hint and the empty
 *  state's [data-cmd-kbd]) and the launcher tooltip, per platform. */
function syncCmdKbdHint() {
  const keys = CMD_IS_MAC ? '⌘⇧F' : 'Ctrl+Shift+F';
  document.querySelectorAll('#cmd-kbd-hint, [data-cmd-kbd]').forEach(el => {
    el.textContent = keys;
  });
  const launch = document.getElementById('cmd-launch');
  if (launch) launch.title = `Search all questions (${keys})`;
}

/** ⌘⇧F / Ctrl+Shift+F is primary; ⌘E / Ctrl+E stays as the legacy alias. */
function paletteShortcutMatches(e) {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
  const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
  if (key === 'f' && e.shiftKey) return true;
  if (key === 'e' && !e.shiftKey) return true;
  return false;
}





// ── Event wiring ───────────────────────────────────────────────
function syncTopicTabsActive(tab) {
  document.querySelectorAll('#topic-tabs .topic-tab[data-tab]').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
}

function syncDiffFilterChipsUI() {
  document.querySelectorAll('#diff-chips .chip[data-diff]').forEach(node => {
    const on = state.diffFilter === node.dataset.diff;
    node.classList.toggle('active', on);
    node.setAttribute('aria-pressed', String(on));
  });
}

/**
 * The sidebar memory slider shows the memory filter: full strength at the
 * filtered step, dimmed at 0 with no lit label when no memory filter is on
 * (none, or the ⭐ chip — which used to leave the slider bright on "Unseen",
 * and a memory pick after a clear used to stay dimmed).
 */
function syncSidebarMemoryRange() {
  const range = document.getElementById('sidebar-memory-range');
  if (!range) return;
  const memValue = getSliderValueFromStatus(state.statusFilter);
  const value = memValue === null ? 0 : memValue;
  range.style.opacity = memValue === null ? '0.6' : '1';
  range.value = String(value);
  range.setAttribute('aria-valuenow', String(value));
  range.setAttribute('aria-valuetext', memValue === null
    ? 'No memory filter'
    : `Filter: ${MEMORY_LABELS[value]} (double-click to clear)`);
  syncMemoryStepLabels('.memory-labels-enhanced .memory-lbl-enhanced', memValue);
}

function syncMemoryFilterUI() {
  // The ⭐ chip is the only `[data-status]` chip in the markup; memory is the slider.
  document.querySelectorAll('#importance-chips .chip[data-status]').forEach(node => {
    const on = state.statusFilter === node.dataset.status;
    node.classList.toggle('active-star', on);
    node.setAttribute('aria-pressed', String(on));
  });
  syncSidebarMemoryRange();
}


function isShortcutSuppressedTarget(el) {
  if (!el || el === document.body) return false;
  if (el.id === 'cmd-input') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
}

/** Space/Enter on a focused control belong to that control (a toggle, a
 *  sidebar row, a related-question button), not to the global reveal key. */
function isActivatableTarget(el) {
  return Boolean(el && el.closest && el !== document.body
    && el.closest('button, a[href], summary, [role="button"], [role="switch"], [role="option"]'));
}

function wireResetMemoryButton() {
  const resetBtn = document.getElementById('reset-memory-btn');
  if (!resetBtn) return;
  
  resetBtn.addEventListener('click', () => {
    if (confirm('Reset all questions to unseen? This will clear your progress but keep your ratings.')) {
      state.seen = new Set();
      saveSeen();
      renderList();
      
      
      // Flash confirmation
      const icon = resetBtn.querySelector('.reset-icon');
      if (icon) {
        const originalText = icon.textContent;
        icon.textContent = '✓';
        setTimeout(() => {
          icon.textContent = originalText;
        }, 1000);
      }
    }
  });
}

async function initializeApp() {
  initTheme();
  initZoom();
  questions = QuestionDB.all();
  loadLearningMode();
  loadRoadmapMode();
  loadFocusMode();
  buildCmdSearchStructures();
  // Concept notes load in the background: the first render never waits on
  // them (init() re-renders once they land — see onNotesLoaded).
  notesLoadPromise = loadNotes();
  // Load progress from server with localStorage fallback and one-time import
  const serverAvailable = await loadProgressWithServerFallback();
  if (!serverAvailable) {
    loadRatings();
    loadSeen();
  }
  purgeCollapsedCardStorage();
  restoreStateFromURL();
}

function restoreStateFromURL() {
  const raw = window.location.hash.replace(/^#/, '');
  const urlParams = new URLSearchParams(raw);
  const urlTab = urlParams.get('tab');
  let urlQuestion = urlParams.get('q');

  // Concept-note forms: `#tab=<topic>&note=<id>` (notes section, that note
  // open) and `#tab=<topic>&notes` (notes section, nothing selected). The old
  // `&s=<idx>` section param is ignored. Validated against the registry only:
  // the file may still be loading, in which case renderNotePane shows a
  // loading state and onNotesLoaded re-renders once it lands.
  const urlNote = urlParams.get('note');
  const note = urlNote ? NotesDB.get(urlNote) : null;
  if (note) {
    state.notesSelected = true;
    state.activeNoteId = note.id;
    state.showRoadmap = false;
    if (VALID_TABS.includes(note.topic)) state.activeTab = note.topic;
    return;
  }
  if (urlParams.has('notes') && urlTab && VALID_TABS.includes(urlTab) && NotesDB.byTopic(urlTab).length) {
    state.notesSelected = true;
    state.activeNoteId = null;
    state.showRoadmap = false;
    state.activeTab = urlTab;
    return;
  }
  clearNotesSelection();

  // Documented short form `#sd-75`: a bare question id, no key=value pairs.
  if (!urlQuestion && raw && raw.indexOf('=') === -1 && questions.some(item => item.id === raw)) {
    urlQuestion = raw;
  }
  if (urlQuestion && !questions.some(item => item.id === urlQuestion)) urlQuestion = null;

  if (urlTab && VALID_TABS.includes(urlTab)) {
    state.activeTab = urlTab;
  }

  if (urlQuestion) {
    state.selectedId = urlQuestion;
    state.cardRevealed = state.learningMode;
    state.showRoadmap = false;
    const questionFromUrl = getQuestionById(urlQuestion);
    if (questionFromUrl && VALID_TABS.includes(questionFromUrl.type)) {
      state.activeTab = questionFromUrl.type;
      state.activeFeedSection = { type: questionFromUrl.type, section: questionFromUrl.section };
      clearFeedSectionPin();
    }
  } else if (urlTab && VALID_TABS.includes(urlTab)) {
    // The hash names a topic and no question. Authoritative so the same
    // function can drive hashchange re-routing: drop any stale selection.
    state.selectedId = null;
    state.cardRevealed = false;
    state.activeFeedSection = null;
  }
}

function initializeTopicControls() {
  syncTopicTabsActive(state.activeTab);

  document.querySelectorAll('#topic-tabs .topic-tab[data-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.dataset.tab;
      if (!VALID_TABS.includes(tabId)) return;
      syncTopicTabsActive(tabId);
      onTopicChange(tabId);
    });
  });
}

function initializeSearchAndFilters() {
  document.querySelectorAll('#diff-chips .chip[data-diff]').forEach(btn => {
    const diff = btn.dataset.diff;
    btn.addEventListener('click', () => {
      state.diffFilter = state.diffFilter === diff ? null : diff;
      syncDiffFilterChipsUI();
      renderList();
    });
  });

  // Initialize tag filter search
  initTagFilterSearch();
}

function initializeMemoryFilters() {
  const onStatusFilterPick = val => {
    state.statusFilter = state.statusFilter === val ? null : val;
    clearFeedSectionPin();
    syncMemoryFilterUI();
    renderList();
  };

  document.querySelectorAll('#importance-chips .chip[data-status]').forEach(btn => {
    btn.addEventListener('click', () => onStatusFilterPick(btn.dataset.status));
  });

  const sidebarMemoryRange = document.getElementById('sidebar-memory-range');
  if (sidebarMemoryRange) {
    sidebarMemoryRange.addEventListener('input', e => {
      onStatusFilterPick(getStatusFromSliderValue(e.target.value));
    });
    
    sidebarMemoryRange.addEventListener('dblclick', () => {
      if (state.statusFilter) {
        state.statusFilter = null;
        clearFeedSectionPin();
        syncMemoryFilterUI();
        renderList();
      }
    });
  }

  const detailRange = document.getElementById('detail-memory-range');
  if (detailRange) {
    detailRange.addEventListener('input', e => {
      if (state.selectedId) applyDetailMemoryRange(state.selectedId, e.target.value);
    });
  }

  wireResetMemoryButton();
}

function initializeEventListeners() {
  const quizRevealCover = document.getElementById('quiz-reveal-cover');
  if (quizRevealCover) quizRevealCover.addEventListener('click', revealCard);
}

function initializeKeyboardHandlers() {
  document.addEventListener('keydown', e => {
    if (handleZoomShortcut(e)) return;

    // ⌘⇧F / Ctrl+Shift+F (primary) and ⌘E / Ctrl+E (alias). Both are
    // suppressed while focus is in a text field other than the palette
    // input — ⌘E used to preventDefault unconditionally and ate the
    // browser's/other app's keystroke even inside inputs.
    if (paletteShortcutMatches(e)) {
      if (isShortcutSuppressedTarget(e.target)) return;
      e.preventDefault();
      toggleCmdPalette();
      return;
    }

    if (cmdPaletteOpen) {
      handleCommandPaletteKeyboard(e);
      return;
    }

    // The diagram modal owns the keyboard while open (its own listener
    // handles Esc); arrows / 1-2-3 must not drive the page behind it.
    const diagramModal = document.getElementById('diagram-modal');
    if (diagramModal && !diagramModal.hidden) return;

    if (isShortcutSuppressedTarget(e.target)) return;

    handleMainKeyboardShortcuts(e);
  });
}

function handleCommandPaletteKeyboard(e) {
  const keys = {
    'Escape': () => closeCmdPalette(),
    'Enter': () => {
      if (cmdSuggestCtx) acceptCmdSuggestion();
      else confirmCmdSelection();
    },
    'ArrowDown': () => moveCmdSelection(1),
    'ArrowUp': () => moveCmdSelection(-1),
    'PageDown': () => moveCmdSelection(cmdPageRows()),
    'PageUp': () => moveCmdSelection(-cmdPageRows()),
    'Home': () => setCmdSelection(0),
    'End': () => setCmdSelection(cmdResultsList.length - 1),
  };

  if (keys[e.key]) {
    e.preventDefault();
    keys[e.key]();
    return;
  }

  if (e.key === 'Tab') {
    e.preventDefault();
    if (cmdSuggestCtx) {
      // In suggest mode Tab accepts the highlighted completion instead of
      // walking focus; Shift+Tab is a no-op. Escape still closes the palette.
      if (!e.shiftKey) acceptCmdSuggestion();
      return;
    }
    // Real focus trap: the overlay says aria-modal="true", so Tab must not
    // walk out of the dialog. Committing stays Enter-only — no arrow preview.
    trapCmdFocus(e.shiftKey);
    return;
  }

  const input = document.getElementById('cmd-input');
  if (input && e.target !== input) {
    // Focus can sit on the panel/body (e.g. after a mouse drag); printable
    // keys should still type into the search box.
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      input.focus();
    }
  }
  if (e.target === input) return;

  const blockWhileOpen = [' ', 'ArrowLeft', 'ArrowRight', '1', '2', '3'];
  if (blockWhileOpen.includes(e.key)) {
    e.preventDefault();
  }
}

function handleMainKeyboardShortcuts(e) {
  // Captured before this handler claims the key: Escape while the diagram modal
  // is open is consumed by its own document listener (which preventDefault()s
  // first), and roadmap mode must not read that as its own. The command palette
  // never gets here — the dispatcher hands it the key first.
  const consumed = e.defaultPrevented;

  // A concept note has nothing to reveal or rate. ↑/↓ move across note cards
  // (navigateList); ←/→ keep their question-history meaning.
  if (state.notesSelected && !state.showRoadmap) {
    if (e.key === ' ' || e.key === '1' || e.key === '2' || e.key === '3') return;
  }

  // Space on a focused control is that control's own activation: a sidebar
  // row's handler used to select the section AND the global handler revealed
  // the card, and Space on a topbar switch never toggled it.
  if (e.key === ' ' && (consumed || isActivatableTarget(e.target))) return;

  // Bare F only: ⌘F / Ctrl+F stay the browser's find.
  if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    toggleFocusMode();
    return;
  }

  const shortcuts = {
    'ArrowDown': () => navigateList(1),
    'ArrowUp': () => navigateList(-1),
    ' ': () => revealCard(),
    '1': () => state.selectedId && state.cardRevealed && setRating(state.selectedId, 'know'),
    '2': () => state.selectedId && state.cardRevealed && setRating(state.selectedId, 'shaky'),
    '3': () => state.selectedId && state.cardRevealed && setRating(state.selectedId, 'review'),
    'ArrowLeft': () => historyBack(),
    'ArrowRight': () => historyForward(),
    'Escape': () => {
      // Roadmap mode is a pane mode, so Esc leaves it — back to whatever
      // question was open. (The palette handles its own Esc before this.)
      if (state.showRoadmap && !consumed) exitRoadmapMode();
    },
  };

  if (shortcuts[e.key]) {
    e.preventDefault();
    shortcuts[e.key]();
  }
}

function initializeUIState() {
  syncLearningModeUI();

  // The restored mode has to be reflected on the switch before the first render.
  syncRoadmapToggleUI();

  syncDiffFilterChipsUI();
  syncMemoryFilterUI();
}

function renderApp() {
  renderList();
  renderMainPanel();

  if (state.selectedId) {
    requestAnimationFrame(() => {
      const el = document.querySelector('.q-item.selected');
      if (el) el.scrollIntoView({ block: 'center' });
    });
  }
}

async function init() {
  await initializeApp();

  initializeTopicControls();

  initializeSearchAndFilters();

  initializeMemoryFilters();
  
  initializeEventListeners();
  wireCommandPalette();
  initializeDiagramModal();
  initializeHashRouting();
  initializeRoadmap();

  initializeKeyboardHandlers();

  initializeUIState();
  syncCmdKbdHint();
  renderApp();
  pushURLState();
  notesLoadPromise.then(onNotesLoaded).catch(err => console.error('Notes failed to load:', err));
}

// ── Utility ────────────────────────────────────────────────────
/**
 * Markdown → HTML for answer cards and concept notes. marked passes raw HTML
 * in the source straight through, and notes are converted from outside
 * material, so the output goes through DOMPurify (loaded beside marked in
 * index.template.html). If that CDN script failed to load, the content is
 * still this repo's own files, so rendering fails open rather than blank.
 */
function renderMarkdown(md, bareLang) {
  const text = String(md);
  if (typeof marked === 'undefined') return `<p>${escapeHtml(text)}</p>`;
  const html = marked.parse(text);
  // Highlight before sanitising: DOMPurify allows span/class, so the token
  // spans survive it.
  const highlighted = applySyntaxHighlight(html, bareLang);
  return typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(highlighted) : highlighted;
}

/**
 * API sketches write bodies on one line (`→ 200 { items: [{ id, name }], next }`).
 * Spread every `{ … }` holding two or more top-level fields over one line per
 * field, indented under the line it sits on, so the card uses the height the
 * Core Entities block beside it already takes. Single-field braces, `[ … ]`
 * scalar lists and anything in quotes or `( … )` stay inline. Only bare,
 * ```http and ```api fences are touched; Kotlin/TS/JSON keep their own shape.
 */
const API_OPEN = { '{': '}', '[': ']', '(': ')' };

/**
 * True when the group opened at `line[i]` holds a comma anywhere inside it
 * (nested `{}`/`[]` included, so `{ changed: [{ a, b }] }` spreads its outer
 * brace too) — except inside quotes or `( … )` asides.
 */
function apiGroupHasComma(line, i) {
  let depth = 0;
  let parens = 0;
  let inStr = false;
  for (let j = i + 1; j < line.length; j++) {
    const ch = line[j];
    if (inStr) {
      if (ch === '"') inStr = false;
    } else if (ch === '"') {
      inStr = true;
    } else if (ch === '(') {
      parens++;
    } else if (ch === ')') {
      parens = Math.max(0, parens - 1);
    } else if (ch === '{' || ch === '[') {
      depth++;
    } else if (ch === '}' || ch === ']') {
      if (depth === 0) return false;
      depth--;
    } else if (ch === ',' && parens === 0) {
      return true;
    }
  }
  return false;
}

function expandApiLine(line) {
  if (!/\{[^}]*,/.test(line)) return line;
  const base = /^\s*/.exec(line)[0];
  const stack = []; // one entry per open group: true = spread over lines
  let depth = 0;
  let inStr = false;
  let out = '';
  const pad = () => '\n' + base + '  '.repeat(depth);
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inStr) {
      out += ch;
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
    } else if (API_OPEN[ch]) {
      const spread = ch === '{' && apiGroupHasComma(line, i);
      stack.push(spread);
      if (spread) {
        depth++;
        out += ch + pad();
        while (line[i + 1] === ' ') i++;
      } else {
        out += ch;
      }
    } else if (ch === '}' || ch === ']' || ch === ')') {
      if (stack.pop()) {
        depth--;
        out = out.trimEnd() + pad() + ch;
      } else {
        out += ch;
      }
    } else if (ch === ',' && stack[stack.length - 1] === true) {
      out += ',' + pad();
      while (line[i + 1] === ' ') i++;
    } else {
      out += ch;
    }
  }
  return out;
}

function expandApiBodies(md) {
  return String(md).replace(/```(\w*)\n([\s\S]*?)```/g, (block, lang, code) =>
    (!lang || lang === 'http' || lang === 'api')
      ? '```' + lang + '\n' + code.split('\n').map(expandApiLine).join('\n') + '```'
      : block);
}

/**
 * System-design API sketches: `METHOD /path` lines, `→ status` replies,
 * headers, `{ field }` bodies and `#` / `(…)` asides. Bare ``` fences in the
 * `api` card and ```http fences use it — Prism's own `http` grammar needs a
 * full `HTTP/1.1` request line, which these sketches never write.
 */
if (typeof Prism !== 'undefined') {
  Prism.languages.api = {
    comment: [/#.*/, /\/\/.*/, { pattern: /(\s)\((?:[^()\n]|\([^()\n]*\))*\)/, lookbehind: true }],
    string: /"[^"\n]*"/,
    // url before keyword: its lookbehind needs the method still in the text.
    url: {
      pattern: /(\b(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|WSS?)\s+)[^\s]+/,
      lookbehind: true,
      alias: 'function', // the palette paints .url as plain ink
      inside: { variable: /\{[^}]*\}|<[^>]*>/, operator: /[?&=]/ },
    },
    keyword: { pattern: /(^[ \t]*)(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|WSS?)\b/m, lookbehind: true },
    number: { pattern: /(→\s*)\d{3}\b/, lookbehind: true },
    'attr-name': /\b[A-Z][A-Za-z]*(?:-[A-Z0-9][A-Za-z0-9]*)+\b/,
    property: /\b[\w.-]+(?=:\s)/,
    operator: /→|←|↔|\|/,
    punctuation: /[{}[\],]/,
  };
  Prism.languages.http = Prism.languages.api;

  // Prism's Kotlin grammar leaves type names untokenized (String, Long, a
  // data class name reads as a function call). Mark capitalised identifiers
  // as types, ALL_CAPS enum constants excluded (they need a lowercase letter).
  if (Prism.languages.kotlin) {
    Prism.languages.insertBefore('kotlin', 'keyword', {
      'class-name': /\b[A-Z][A-Za-z0-9_]*[a-z][A-Za-z0-9_]*\b/,
    });
  }
}

/**
 * Core Entities as Kotlin. The data writes each entity as a bullet,
 * `- **Name**: field, field (note), status (A, B); prose`, with no types, so
 * the leading run of those bullets becomes one ```kotlin block of
 * `data class`es: types are guessed from field names (entityFieldType), an
 * all-caps or one-word list in parens becomes an `enum class`, other parens a
 * trailing comment, prose after `;` a KDoc. Whatever follows the run (a
 * **Storage** note, a table) stays markdown. Render-only: the palette still
 * indexes the source text.
 * shortcut: types are name heuristics, not data; give entities real types in
 * data/system-design.js if a wrong guess starts to mislead.
 */
function entityFieldType(name) {
  const n = name.toLowerCase();
  if (/^(is|has|can|should)[A-Z]/.test(name) || /(ByMe|Liked|Enabled|Seen|Deleted|Muted|Pinned)$/.test(name)
    || ['deleted', 'trusted', 'dirty', 'enabled', 'active', 'read', 'pinned', 'muted', 'halted', 'instock'].includes(n)) return 'Boolean';
  if (n === 'id' || /Id$/.test(name)) return 'String';
  if (/Ids$/.test(name)) return 'List<String>';
  if (n === 'ts' || /(At|Time|Timestamp)$/.test(name) || ['timestamp', 'expiry', 'createdat'].includes(n)) return 'Instant';
  if (['lat', 'lng', 'lon', 'latitude', 'longitude'].includes(n) || /(Score|Rate|Ratio|Percent)$/.test(name) || ['score', 'rate', 'ratio'].includes(n)) return 'Double';
  if (/(Count|Minor|Bytes|Ms|Seconds|Seq|Version|Size|Length|Offset|Position|Attempts|Revision|Index|Limit|Total|Number|Ttl)$/.test(name)
    || ['count', 'seq', 'version', 'revision', 'attempts', 'size', 'position', 'offset', 'priority', 'weight', 'quantity', 'qty', 'width', 'height', 'bytecount'].includes(n)) return 'Long';
  if (['ciphertext', 'nonce', 'salt', 'payload', 'blob', 'bytes'].includes(n) || /^wrapped|Blob$|Bytes$/.test(name)) return 'ByteArray';
  if (/(Params|Map|Headers|Properties|Metadata)$/.test(name) || ['params', 'headers', 'properties', 'metadata'].includes(n)) return 'Map<String, String>';
  if (/(Url|Uri|Key|Token|Hash|Ref|Name|Body|Text|Status|Address)$/.test(name)) return 'String';
  if (/[^s]s$/.test(n) && n.length > 3) return 'List<String>';
  return 'String';
}

/** Split on `sep` characters that sit outside parentheses. */
function splitTopLevel(text, sep) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && sep.includes(ch)) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const pascal = (s) => s.replace(/[^A-Za-z0-9]+(.)?/g, (m, c) => (c ? c.toUpperCase() : '')).replace(/^./, (c) => c.toUpperCase());
const plainText = (s) => s.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim();

/** Wrap prose into `/** … *\/` lines of at most ~64 characters. */
function kdoc(text, indent = '') {
  const words = plainText(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line && (line + ' ' + w).length > 64) {
      lines.push(line);
      line = w;
    } else {
      line = line ? line + ' ' + w : w;
    }
  }
  if (line) lines.push(line);
  if (lines.length === 1) return `${indent}/** ${lines[0]} */`;
  return [`${indent}/**`, ...lines.map((l) => `${indent} * ${l}`), `${indent} */`].join('\n');
}

function entityToKotlin(rawName, rest) {
  const name = pascal(plainText(rawName));
  const [fieldsPart, ...noteParts] = splitTopLevel(rest, ';');
  const note = noteParts.join(';').trim();
  const ident = /^[a-z][A-Za-z0-9_]*$/;
  const lines = [];
  const enums = [];
  for (const raw of splitTopLevel(fieldsPart, ',')) {
    const item = plainText(raw);
    if (!item) continue;
    const m = /^(.*?)\s*(?:\((.*)\))?$/.exec(item);
    const names = m[1].split(/\s+(?:or|and)\s+/);
    if (!names.every((w) => ident.test(w))) {
      lines.push(`    // ${item}`);
      continue;
    }
    const paren = (m[2] || '').trim();
    const choices = paren.split(/\s*,\s*(?:or\s+)?|\s+or\s+/);
    const isEnum = choices.length >= 2 && choices.every((c) => /^[A-Za-z][A-Za-z_]*$/.test(c));
    const either = names.length > 1 && /\sor\s/.test(m[1]);
    names.forEach((field, i) => {
      let type = entityFieldType(field);
      if (isEnum) {
        type = name + pascal(field);
        enums.push(`enum class ${type} { ${choices.map((c) => c.toUpperCase()).join(', ')} }`);
      }
      if (either) type += '?';
      const comments = [];
      if (paren && !isEnum && i === 0) comments.push(paren);
      if (either && i === 0) comments.push(`one of ${names.join(' / ')}`);
      lines.push(`    val ${field}: ${type},` + (comments.length ? ` // ${comments.join('; ')}` : ''));
    });
  }
  const out = [];
  if (lines.some((l) => l.trimStart().startsWith('val '))) {
    if (note) out.push(kdoc(note));
    out.push(`data class ${name}(`, ...lines, ')');
  } else {
    // Nothing field-shaped: the bullet is prose, so it reads as a KDoc'd type.
    const prose = lines.map((l) => l.replace(/^\s*\/\/\s*/, '')).join(', ');
    const doc = [prose, note].filter(Boolean).join('; ');
    if (doc) out.push(kdoc(doc));
    out.push(`class ${name}`);
  }
  return [...out, ...enums].join('\n');
}

/** Leading `- **Name**: …` bullets → one ```kotlin fence; the rest untouched. */
function entitiesToKotlin(md) {
  const lines = String(md).split('\n');
  const blocks = [];
  let i = 0;
  for (; i < lines.length; i++) {
    const m = /^\s*[-*]\s+\*\*([^*]+)\*\*\s*:?\s*(.*)$/.exec(lines[i]);
    if (!m) break;
    blocks.push(entityToKotlin(m[1].replace(/:$/, ''), m[2]));
  }
  if (!blocks.length) return md;
  return '```kotlin\n' + blocks.join('\n\n') + '\n```\n' + lines.slice(i).join('\n');
}

/** Language a marked code fence declares, or '' when it has none. */
function codeFenceLanguage(codeClass) {
  const m = /language-([\w-]+)/.exec(codeClass || '');
  return m ? m[1] : '';
}

/**
 * Colour fenced code blocks with Prism (VS Code Dark+ palette in style.css).
 * marked has no built-in highlighter since v5, so this runs over its output —
 * one code path for detail cards, notes, palette snippets and deep-dive tiers.
 *
 * `language-mermaid` is skipped: runMermaidInContainer swaps that whole <pre>
 * for the rendered diagram. An unregistered language or a missing Prism
 * returns the block verbatim, which is the plain rendering.
 */
function applySyntaxHighlight(html, bareLang) {
  if (typeof Prism === 'undefined' || html.indexOf('<pre>') === -1) return html;
  return html.replace(
    /<pre><code(?:\s+class="([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g,
    (block, cls, code) => {
      let lang = codeFenceLanguage(cls);
      // Prism has no `plaintext`, and marked emits that for a bare ``` fence.
      if (!lang || lang === 'plaintext') lang = bareLang || '';
      if (!lang || lang === 'mermaid') return block;
      const grammar = Prism.languages[lang];
      if (!grammar) return block;
      // marked HTML-escaped the source; decode once so Prism re-escapes it.
      const ta = document.createElement('textarea');
      ta.innerHTML = code;
      try {
        return `<pre><code class="language-${lang}">${Prism.highlight(ta.value, grammar, lang)}</code></pre>`;
      } catch (e) {
        return block;
      }
    }
  );
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape a title, then turn `...` spans into <code>...</code> inline code. */
function titleHtml(t) {
  const s = escapeHtml(String(t));
  return s.replace(/`([^`]+)`/g, '<code>$1</code>');
}

// ── Focus mode ─────────────────────────────────────────────────
// Hides the sections sidebar and the feed so the detail pane takes the whole
// workspace. Only the layout changes: ↑/↓ still walk the hidden feed, and the
// palette, history and roadmap behave as before. Persisted per viewer.
function setFocusMode(on, { moveFocus = false } = {}) {
  if (on) document.body.classList.remove('panes-open');
  document.body.classList.toggle('focus-mode', on);
  const btn = document.getElementById('focus-btn');
  const rail = document.getElementById('focus-rail');
  if (btn) btn.setAttribute('aria-expanded', String(!on));
  if (rail) rail.setAttribute('aria-expanded', String(!on));
  try {
    localStorage.setItem(FOCUS_MODE_STORAGE_KEY, on ? '1' : '0');
  } catch (e) {}
  // The control that was clicked disappears; hand focus to its counterpart.
  if (moveFocus) (on ? rail : btn)?.focus();
}

function toggleFocusMode(fromControl = false) {
  setFocusMode(!document.body.classList.contains('focus-mode'), { moveFocus: fromControl });
}

function loadFocusMode() {
  let on = false;
  try {
    on = localStorage.getItem(FOCUS_MODE_STORAGE_KEY) === '1';
  } catch (e) {}
  setFocusMode(on);
}

// ── Panes overlay (narrow windows) ─────────────────────────────
// The sidebar collapses (body.sb-collapsed) as soon as the detail pane would be
// no wider than the feed, and style.css drops the feed at ≤1000px; one pane
// button shows at a time. While the feed is visible it is the feed header's
// #focus-btn: ⇤ (focus mode) on a wide window, ⇥ (open the sections overlay)
// once the sidebar has collapsed. Once the feed is gone the ⇥ rail takes over:
// it leaves focus mode and overlays whatever still does not fit. `panes-open`
// is inert while nothing is collapsed.
const FEED_NARROW = window.matchMedia('(max-width: 1000px)');
/** Phone tier: the bottom bar replaces the rail and the topbar (style.css "Phone tier"). */
const PHONE = window.matchMedia('(max-width: 600px)');
const sidebarCollapsed = () => document.body.classList.contains('sb-collapsed');

/**
 * Collapse the sidebar once the detail pane would be no wider than the feed.
 * Computed from the flex bases rather than measured, so the answer does not
 * depend on whether the sidebar is currently shown (no flip-flop at the edge),
 * and it follows the in-app zoom because the floors and caps are rem.
 * shortcut: mirrors the .sidebar / .feed clamp() bases in style.css by hand;
 * read them from CSS if they start changing often.
 */
function syncSidebarCollapse() {
  const ws = document.querySelector('.workspace');
  if (!ws) return;
  const w = ws.clientWidth;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const clamp = (lo, v, hi) => Math.min(hi, Math.max(lo, v));
  const sidebar = clamp(11 * rem, 0.15 * w, 18 * rem);
  const feed = clamp(16 * rem, Math.min(0.42 * w, 0.134 * w + 19.7 * rem), 34 * rem);
  const collapse = FEED_NARROW.matches || w - sidebar - feed <= feed;
  if (collapse === sidebarCollapsed()) return;
  document.body.classList.toggle('sb-collapsed', collapse);
  if (!collapse) document.body.classList.remove('panes-open');
  syncPaneButton();
}

function setPanesOpen(open) {
  document.body.classList.toggle('panes-open', open);
  document.getElementById('focus-rail')?.setAttribute('aria-expanded', String(open || !document.body.classList.contains('focus-mode')));
  syncPaneButton();
  syncBottomNav();
  if (open) revealCurrentCard();
}

/** The feed header button's glyph and label follow what a click will do. */
function syncPaneButton() {
  const btn = document.getElementById('focus-btn');
  if (!btn) return;
  const open = document.body.classList.contains('panes-open');
  const label = open ? 'Hide sections' : sidebarCollapsed() ? 'Show sections' : 'Hide sections and feed (F)';
  btn.textContent = sidebarCollapsed() && !open ? '⇥' : '⇤';
  btn.title = label;
  btn.setAttribute('aria-label', label.replace(' (F)', ''));
}

function showPanes() {
  if (document.body.classList.contains('panes-open')) return setPanesOpen(false);
  setFocusMode(false, { moveFocus: !sidebarCollapsed() });
  if (sidebarCollapsed()) setPanesOpen(true);
}

function hidePanes() {
  if (document.body.classList.contains('panes-open')) setPanesOpen(false);
  else if (sidebarCollapsed()) setPanesOpen(true); // sidebar collapsed, feed still here
  else toggleFocusMode(true);
}

function initPanesOverlay() {
  syncSidebarCollapse();
  syncPaneButton();
  window.addEventListener('resize', syncSidebarCollapse);
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('panes-open') || e.target.closest('#focus-rail, #focus-btn, #bn-panes')) return;
    // On a phone the topbar only shows inside the overlay, so a tab pick stays in it.
    const inPanes = e.target.closest('.sidebar, .feed') || (PHONE.matches && e.target.closest('.topbar'));
    // A question card is the end of the trip; a section pick only when the feed
    // is not in the overlay (otherwise the user still has to pick from it).
    const done = e.target.closest('.qcard') || (!FEED_NARROW.matches && e.target.closest('.sb-item'));
    if (!inPanes || done) setPanesOpen(false);
  }, true); // capture: a section click re-renders the list and detaches e.target
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('panes-open')) setPanesOpen(false);
  });
}

// ── Phone tier: bottom bar, menu, gestures ─────────────────────
// ▤ Questions · 🔍 Search · ☰ Menu. Each opens as an Android modal bottom
// sheet — rounded top corners, a drag handle, a scrim — and closes on the
// scrim, Esc, its bar button or a swipe down. The menu owns no state: its
// rows click the real #roadmap-btn / #mode-toggle / #theme-toggle /
// #reset-memory-btn controls, then re-read their aria-checked.
// The logical state, not `hidden`: `hidden` only flips after the closing
// animation, and the bar must stop highlighting Menu the moment it closes.
const phoneMenuOpen = () => document.body.classList.contains('menu-open');

function syncBottomNav() {
  const set = (id, on) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-expanded', String(on));
  };
  set('bn-menu', phoneMenuOpen());
  set('bn-panes', document.body.classList.contains('panes-open'));
  set('bn-search', cmdPaletteOpen);
  syncSheetCloser();
}

// Android Back closes the open sheet. Browsers without CloseWatcher keep their default.
let sheetCloser = null;
function syncSheetCloser() {
  const open = PHONE.matches &&
    (cmdPaletteOpen || phoneMenuOpen() || document.body.classList.contains('panes-open'));
  if (open && !sheetCloser && window.CloseWatcher) {
    sheetCloser = new CloseWatcher();
    sheetCloser.onclose = () => {
      sheetCloser = null;
      if (cmdPaletteOpen) closeCmdPalette();
      if (phoneMenuOpen()) setPhoneMenuOpen(false);
      if (document.body.classList.contains('panes-open')) setPanesOpen(false);
    };
  } else if (!open && sheetCloser) {
    sheetCloser.destroy();
    sheetCloser = null;
  }
}

/** Scroll the selected question card into view at the bottom of the feed. */
function revealCurrentCard() {
  if (!state.selectedId) return;
  const card = document.querySelector(`.qcard[data-id="${state.selectedId}"]`);
  if (!card) return;
  card.scrollIntoView({ block: 'end', behavior: 'instant' });
}

function renderPhoneMenu() {
  document.querySelectorAll('#phone-menu .pm-row[data-proxy]').forEach(row => {
    const src = document.getElementById(row.dataset.proxy);
    if (!src || !src.hasAttribute('aria-checked')) return;
    const checked = src.getAttribute('aria-checked') === 'true';
    row.setAttribute('aria-checked', String(checked));
  });
}

function setPhoneMenuOpen(open) {
  const menu = document.getElementById('phone-menu');
  if (!menu) return;
  if (open) {
    renderPhoneMenu();
    if (document.body.classList.contains('panes-open')) setPanesOpen(false);
    if (cmdPaletteOpen) closeCmdPalette();
    bumpSheetGeneration(menu);
    menu.hidden = false;
    menu.classList.remove('sheet-closing');
    menu.classList.add('sheet-open');
  } else if (!menu.hidden) {
    menu.classList.remove('sheet-open');
    menu.classList.add('sheet-closing');
    afterSheetAnimation(menu, 'sheet-down', () => {
      menu.hidden = true;
      menu.classList.remove('sheet-closing');
    });
  }
  document.body.classList.toggle('menu-open', open);
  syncBottomNav();
  if (open) menu.querySelector('.pm-row')?.focus();
}

function initBottomNav() {
  const menu = document.getElementById('phone-menu');
  if (!menu) return;
  document.getElementById('bn-menu')?.addEventListener('click', () => setPhoneMenuOpen(!phoneMenuOpen()));
  document.getElementById('bn-panes')?.addEventListener('click', () => {
    setPhoneMenuOpen(false);
    showPanes();
  });
  document.getElementById('bn-search')?.addEventListener('click', () => {
    setPhoneMenuOpen(false);
    if (document.body.classList.contains('panes-open')) setPanesOpen(false);
    toggleCmdPalette();
  });
  document.getElementById('cmd-close')?.addEventListener('click', () => closeCmdPalette());

  menu.addEventListener('click', e => {
    const row = e.target.closest('.pm-row');
    if (!row) return;
    const src = document.getElementById(row.dataset.proxy);
    if (!src) return;
    src.click();
    if (row.dataset.proxy === 'reset-memory-btn' || row.dataset.proxy === 'roadmap-btn') setPhoneMenuOpen(false);
    else renderPhoneMenu();
  });
  document.addEventListener('click', e => {
    if (phoneMenuOpen() && !e.target.closest('#phone-menu, #bn-menu')) setPhoneMenuOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && phoneMenuOpen()) {
      setPhoneMenuOpen(false);
      document.getElementById('bn-menu')?.focus();
    }
  });
  PHONE.addEventListener('change', () => { if (!PHONE.matches) setPhoneMenuOpen(false); });
  syncBottomNav();
}

/** Track the on-screen keyboard height so the search sheet's input row sits
 *  above it (visualViewport). Sets --kb on <html>. */
function trackKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  // Only a focused text field can raise a keyboard; browser chrome and pinch-zoom
  // also shrink the visual viewport and must not lift the Search sheet off the bar.
  const update = () => {
    const typing = document.activeElement?.matches?.('input, textarea, [contenteditable="true"]');
    const gap = Math.round(window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', (typing && gap > 120 ? gap : 0) + 'px');
  };
  document.addEventListener('focusin', update);
  document.addEventListener('focusout', () => setTimeout(update, 50));
  vv.addEventListener('resize', update);
  update();
}

/** True when `el` sits inside something that scrolls sideways (code, tables, the roadmap). */
function inHorizontalScroller(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.id === 'detail-roadmap') return true;
    if (n.scrollWidth > n.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return true;
  }
  return false;
}

/**
 * Touch only (touch events never fire for a mouse): a horizontal swipe on the
 * detail pane steps previous/next like ‹ ›, and a swipe in from the left edge
 * opens the sections + questions overlay. Swiping down does NOT dismiss sheets
 * — use the sheet's own close controls instead.
 */
function initTouchGestures() {
  const EDGE = 24, MIN_DX = 60, MAX_MS = 700;
  let start = null;
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { start = null; return; }
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY, at: Date.now(), target: e.target };
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!start) return;
    const s = start;
    start = null;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (Date.now() - s.at > MAX_MS) return;
    if (adx < MIN_DX || adx < 1.5 * ady) return;
    if (cmdPaletteOpen || phoneMenuOpen()) return;
    if (document.body.classList.contains('panes-open')) {
      if (dx < 0 && s.target.closest('.sidebar, .feed')) setPanesOpen(false);
      return;
    }
    if (s.x <= EDGE && dx > 0 && sidebarCollapsed()) {
      showPanes();
      return;
    }
    if (!s.target.closest('#main-panel') || inHorizontalScroller(s.target)) return;
    const delta = dx < 0 ? 1 : -1;
    if (state.notesSelected && state.activeNoteId) stepNote(delta);
    else if (!state.showRoadmap && state.selectedId) stepQuestion(delta);
  }, { passive: true });
}

// ── Resizable Sidebar ──────────────────────────────────────────
function initResize() {
  const handle = document.getElementById('resize-handle');
  const sidebar = document.querySelector('.sidebar');
  if (!handle || !sidebar) return;

  // Restore saved width
  let saved = NaN;
  try {
    saved = parseInt(localStorage.getItem('sidebar-width'), 10);
  } catch (e) {}
  // Same clamp as the drag, so a corrupt or stale value cannot stick.
  sidebar.style.width = (Number.isFinite(saved) ? Math.min(800, Math.max(500, saved)) : 600) + 'px';

  let startX, startW;

  handle.addEventListener('mousedown', e => {
    startX = e.clientX;
    startW = sidebar.offsetWidth;
    handle.classList.add('dragging');
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const onMove = e => {
      const dx = e.clientX - startX;
      const newW = Math.min(800, Math.max(500, startW + dx));
      sidebar.style.width = newW + 'px';
    };

    const onUp = () => {
      handle.classList.remove('dragging');
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      try {
        localStorage.setItem('sidebar-width', String(sidebar.offsetWidth));
      } catch (e) {}
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

/**
 * Fetch progress from the server.
 * @returns {Promise<Object>} { ratings, seen } or throws
 */
async function fetchProgressFromServer() {
  try {
    const response = await fetch(`${SERVER_API_BASE}/api/progress`);
    if (!response.ok) throw new Error(`Server error: ${response.status}`);
    const data = await response.json();
    // Validate data structure
    if (!data || typeof data !== 'object' || !data.ratings || typeof data.ratings !== 'object'
      || Array.isArray(data.ratings) || !Array.isArray(data.seen)) {
      throw new Error('Invalid progress data from server');
    }
    // Ensure ratings values are valid
    for (const rating of Object.values(data.ratings)) {
      if (!VALID_RATING_VALUES.has(rating)) {
        throw new Error(`Invalid rating in server data: ${rating}`);
      }
    }
    // Ensure seen items are strings
    for (const id of data.seen) {
      if (typeof id !== 'string') {
        throw new Error(`Invalid seen ID in server data: ${id}`);
      }
    }
    return {
      ratings: data.ratings,
      seen: new Set(data.seen)
    };
  } catch (err) {
    console.warn('Could not fetch progress from server:', err);
    throw err;
  }
}

/**
 * Import localStorage progress to the server (if server is empty).
 * @returns {Promise<boolean>} true if imported
 */
async function importLocalStorageToServer() {
  try {
    // Already sanitised: invalid ratings and non-string seen ids are dropped.
    const ratings = readLocalRatings() || {};
    const seen = readLocalSeen() || new Set();
    if (!Object.keys(ratings).length && !seen.size) return false; // Nothing to import

    const response = await fetch(`${SERVER_API_BASE}/api/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ratings, seen: Array.from(seen) }),
    });
    if (!response.ok) throw new Error(`Server error: ${response.status}`);

    const result = await response.json();
    return Boolean(result && result.imported);
  } catch (err) {
    console.warn('Could not import localStorage to server:', err);
    return false;
  }
}

// ── Boot ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initResize();
  initPanesOverlay();
  initBottomNav();
  trackKeyboard();
  initTouchGestures();
  init().catch(err => console.error('Interview Prep failed to start:', err));
});
