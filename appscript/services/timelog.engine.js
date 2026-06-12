/* ==========================================
   TIME LOG PROCESSOR
========================================== */

function processTimeLog(workspaceId, payload) {
  const db = getOwnerDatabase(workspaceId);

  const {
    user_id,
    email,
    action,
    shift_id,
    device_info,
    location
  } = payload;

  const now = new Date();
  const normalizedAction = normalizeTimeLogAction(action);

  const validation = validateTimeLogAction(
    workspaceId,
    user_id,
    normalizedAction
  );

  if (!validation.ok) {
    return {
      success: false,
      message: validation.message
    };
  }

  const logEntry = buildTimeLogEntry({
    user_id,
    email,
    action: getTimeLogActionValue(normalizedAction),
    shift_id,
    device_info,
    location,
    now
  });

  appendRow(
    db,
    OWNER_WORKSPACE.SHEETS.TIME_LOGS,
    Object.values(logEntry)
  );

  const responseEntry = serializeTimeLogEntry(logEntry);

  return {
    success: true,
    action: responseEntry.action,
    message: `${normalizedAction} recorded successfully`,
    data: responseEntry
  };
}

/* ==========================================
   VALIDATION
========================================== */

function validateTimeLogAction(
  workspaceId,
  user_id,
  action
) {
  const logs = getTodayTimeLogs(
    workspaceId,
    user_id
  );

  const lastAction =
    logs.length > 0
      ? normalizeTimeLogAction(logs[logs.length - 1].action)
      : null;

  if (lastAction === "TIME_OUT") {
    return {
      ok: false,
      message: "Your shift has already ended."
    };
  }

  const ALLOWED = {
    TIME_IN: [
      null
    ],

    BREAK_1_START: [
      "TIME_IN",
      "BREAK_1_END",
      "BREAK_2_END",
      "BREAK_3_END",
      "LUNCH_END"
    ],

    BREAK_1_END: [
      "BREAK_1_START"
    ],

    BREAK_2_START: [
      "TIME_IN",
      "BREAK_1_END",
      "BREAK_2_END",
      "BREAK_3_END",
      "LUNCH_END"
    ],

    BREAK_2_END: [
      "BREAK_2_START"
    ],

    BREAK_3_START: [
      "TIME_IN",
      "BREAK_1_END",
      "BREAK_2_END",
      "BREAK_3_END",
      "LUNCH_END"
    ],

    BREAK_3_END: [
      "BREAK_3_START"
    ],

    LUNCH_START: [
      "TIME_IN",
      "BREAK_1_END",
      "BREAK_2_END",
      "BREAK_3_END"
    ],

    LUNCH_END: [
      "LUNCH_START"
    ],

    TIME_OUT: [
      "TIME_IN",
      "BREAK_1_END",
      "BREAK_2_END",
      "BREAK_3_END",
      "LUNCH_END"
    ]
  };

  const allowed = ALLOWED[action] || [];

  if (!allowed.includes(lastAction)) {
    return {
      ok: false,
      message: buildValidationMessage(
        action,
        lastAction
      )
    };
  }

  return {
    ok: true
  };
}

/* ==========================================
   FRIENDLY ERRORS
========================================== */

function buildValidationMessage(
  action,
  lastAction
) {
  switch (action) {
    case "TIME_IN":
      return "You have already timed in today.";

    case "TIME_OUT":
      return "Please finish your active break or lunch before timing out.";

    case "LUNCH_START":
      return "You cannot start lunch right now.";

    case "LUNCH_END":
      return "No active lunch found.";

    case "BREAK_1_END":
    case "BREAK_2_END":
    case "BREAK_3_END":
      return "No active break found.";

    case "BREAK_1_START":
    case "BREAK_2_START":
    case "BREAK_3_START":
      return "You cannot start a break right now.";

    default:
      return `Cannot perform ${action} right now.`;
  }
}

/* ==========================================
   LOG READS
========================================== */

function getTimeLogsByUser(
  workspaceId,
  user_id
) {
  const db = getOwnerDatabase(workspaceId);
  const rows = getAllRows(
    db,
    OWNER_WORKSPACE.SHEETS.TIME_LOGS
  );

  if (rows.length <= 1) return [];

  const headers = rows[0];

  return rows
    .slice(1)
    .map(row => rowToObject(headers, row))
    .filter(log => log.user_id === user_id);
}

function getTodayTimeLogs(
  workspaceId,
  user_id
) {
  const logs =
    getTimeLogsByUser(
      workspaceId,
      user_id
    ) || [];

  const today =
    formatDateKey(
      new Date()
    );

  return logs
    .filter(log => log.date === today)
    .sort(
      (a, b) =>
        new Date(a.timestamp) -
        new Date(b.timestamp)
    );
}

/* ==========================================
   LOG ENTRY
========================================== */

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
    log_id: `${ID_PREFIX.LOG}-${Utilities.getUuid().slice(0, 8)}`,
    user_id,
    email,
    action,
    timestamp: now,
    date: formatDateKey(now),
    shift_id: shift_id || null,
    device_info: device_info || null,
    location: location || null,
    remarks: null,
    created_at: now
  };
}

/* ==========================================
   HELPERS
========================================== */

function normalizeTimeLogAction(action) {
  return String(action || "")
    .trim()
    .toUpperCase();
}

function getTimeLogActionValue(action) {
  return TIME_LOG_ACTIONS[action] || String(action || "").toLowerCase();
}

function serializeTimeLogEntry(logEntry) {
  return {
    ...logEntry,
    timestamp: logEntry.timestamp
      ? logEntry.timestamp.toISOString()
      : null,
    created_at: logEntry.created_at
      ? logEntry.created_at.toISOString()
      : null
  };
}

function formatDateKey(date) {
  return Utilities.formatDate(
    date,
    APP_CONFIG.TIMEZONE,
    "yyyy-MM-dd"
  );
}
