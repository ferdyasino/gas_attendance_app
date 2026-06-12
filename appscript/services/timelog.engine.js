function processTimeLog(workspaceid, payload) {
  const db = getOwnerDatabase(workspaceid);

  let {
    user_id,
    email,
    action,
    shift_id,
    device_info,
    location
  } = payload;

  if (!action) {
    throw new Error("Missing time log action");
  }

  const now = new Date();
  const dateKey = formatDateKey(now);

  const logsSheet = OWNER_WORKSPACE.SHEETS.TIME_LOGS;

  const lastState = getUserDailyState(db, user_id, dateKey);

  const nextState = applyTimeLogTransition(lastState, action, now);

  const logEntry = buildTimeLogEntry({
    user_id,
    email,
    action,
    shift_id,
    device_info,
    location,
    now
  });

  appendRow(db, logsSheet, Object.values(logEntry));

  saveUserDailyState(db, user_id, dateKey, nextState);

  return {
    success: true,
    state: nextState
  };
}


/* =========================
   STATE
========================= */

function createEmptyState() {
  return {
    time_in: null,
    time_out: null,
    breaks: [],
    lunch: {
      in: null,
      out: null
    },
    status: "NOT_STARTED"
  };
}


/* =========================
   CORE ENGINE
========================= */

function applyTimeLogTransition(state, action, timestamp) {

  const TIME_LOG_STATUS = {
    NOT_STARTED: "NOT_STARTED",
    WORKING: "WORKING",
    ON_BREAK: "ON_BREAK",
    ON_LUNCH: "ON_LUNCH",
    COMPLETED: "COMPLETED"
  };

  state = state || createEmptyState();

  switch (action) {

    case TIME_LOG_ACTIONS.TIME_IN:

      if (state.time_in) {
        throw new Error("You have already timed in today.");
      }

      state.time_in = timestamp;
      state.status = TIME_LOG_STATUS.WORKING;
      break;

    case TIME_LOG_ACTIONS.TIME_OUT:

      if (!state.time_in) {
        throw new Error("Please time in before timing out.");
      }

      if (state.time_out) {
        throw new Error("You have already timed out today.");
      }

      if (state.status === TIME_LOG_STATUS.ON_BREAK) {
        throw new Error("Please end your break before timing out.");
      }

      if (state.status === TIME_LOG_STATUS.ON_LUNCH) {
        throw new Error("Please end your lunch before timing out.");
      }

      state.time_out = timestamp;
      state.status = TIME_LOG_STATUS.COMPLETED;
      break;

    case TIME_LOG_ACTIONS.LUNCH_START:

      if (!state.time_in) throw new Error("Please time in first.");
      if (state.time_out) throw new Error("Shift already ended.");
      if (state.status === TIME_LOG_STATUS.ON_BREAK) throw new Error("End break first.");
      if (state.lunch.in && !state.lunch.out) throw new Error("Lunch already active.");
      if (state.lunch.out) throw new Error("Lunch already completed.");

      state.lunch.in = timestamp;
      state.status = TIME_LOG_STATUS.ON_LUNCH;
      break;

    case TIME_LOG_ACTIONS.LUNCH_END:

      if (!state.lunch.in) {
        throw new Error("No active lunch found.");
      }

      if (state.lunch.out) {
        throw new Error("Lunch already ended.");
      }

      state.lunch.out = timestamp;
      state.status = TIME_LOG_STATUS.WORKING;
      break;

    case TIME_LOG_ACTIONS.BREAK_1_START:
    case TIME_LOG_ACTIONS.BREAK_2_START:
    case TIME_LOG_ACTIONS.BREAK_3_START:

      if (!state.time_in) throw new Error("Please time in first.");
      if (state.time_out) throw new Error("Shift already ended.");
      if (state.status === TIME_LOG_STATUS.ON_BREAK) throw new Error("Already on break.");
      if (state.status === TIME_LOG_STATUS.ON_LUNCH) throw new Error("Currently on lunch.");

      state.breaks.push({
        in: timestamp,
        out: null
      });

      state.status = TIME_LOG_STATUS.ON_BREAK;
      break;

    case TIME_LOG_ACTIONS.BREAK_1_END:
    case TIME_LOG_ACTIONS.BREAK_2_END:
    case TIME_LOG_ACTIONS.BREAK_3_END:

      if (state.status !== TIME_LOG_STATUS.ON_BREAK) {
        throw new Error("No active break found.");
      }

      closeLatestBreak(state, timestamp);
      state.status = TIME_LOG_STATUS.WORKING;
      break;

    default:
      throw new Error(`Invalid time log action: ${action}`);
  }

  return state;
}


/* =========================
   BREAK HANDLER
========================= */

function closeLatestBreak(state, timestamp) {

  const lastBreak = [...state.breaks]
    .reverse()
    .find(b => b.out === null);

  if (!lastBreak) {
    throw new Error("No active break to close");
  }

  lastBreak.out = timestamp;
}


/* =========================
   LOG ENTRY
========================= */

function buildTimeLogEntry({
  user_id,
  email,
  action,
  shift_id,
  device_info,
  location,
  now
}) {
  return {
    log_id: `LOG-${Utilities.getUuid().slice(0, 8)}`,
    user_id,
    email,
    action,
    timestamp: now,
    date: formatDateKey(now),
    shift_id: shift_id || null,
    device_info: device_info || null,
    location: location || null,
    remarks: null,
    created_at: new Date()
  };
}


/* =========================
   CACHE STATE
========================= */

function getUserDailyState(db, user_id, dateKey) {
  const cache = CacheService.getScriptCache();
  const key = `STATE_${user_id}_${dateKey}`;

  const cached = cache.get(key);

  if (!cached) return createEmptyState();

  const state = JSON.parse(cached);

  if (state.time_in) state.time_in = new Date(state.time_in);
  if (state.time_out) state.time_out = new Date(state.time_out);

  if (state.lunch?.in) state.lunch.in = new Date(state.lunch.in);
  if (state.lunch?.out) state.lunch.out = new Date(state.lunch.out);

  state.breaks.forEach(b => {
    if (b.in) b.in = new Date(b.in);
    if (b.out) b.out = new Date(b.out);
  });

  return state;
}

function saveUserDailyState(db, user_id, dateKey, state) {
  const cache = CacheService.getScriptCache();
  const key = `STATE_${user_id}_${dateKey}`;

  cache.put(key, JSON.stringify(state), 21600);
}


/* =========================
   DATE UTIL
========================= */

function formatDateKey(date) {
  return Utilities.formatDate(
    date,
    APP_CONFIG.TIMEZONE,
    "yyyy-MM-dd"
  );
}