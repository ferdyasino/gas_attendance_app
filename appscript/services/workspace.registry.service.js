/**
 * =====================================================
 * WORKSPACE REGISTRY SERVICE (SYNCED)
 * CENTRAL INDEX OF ALL OWNER WORKSPACES
 * =====================================================
 *
 * MASTER DB ONLY:
 * - OWNERS sheet lives in MASTER
 * - Stores mapping: owner → workspace spreadsheet
 */


/**
 * =============================
 * MASTER DB ACCESS
 * =============================
 */
function getOwnersSheetDb() {
  return getMasterDatabase();
}


/**
 * =============================
 * GET REGISTRY ENTRY (BY OWNER EMAIL)
 * =============================
 */
function getWorkspaceRegistryByEmail(ownerEmail) {

  const db = getOwnersSheetDb();

  const result = findRowByValue(
    db,
    DB_CONFIG.SHEETS.OWNERS,
    "email",
    ownerEmail
  );

  if (!result) return null;

  const headers = getHeaders(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  return rowToObject(headers, result.data);
}


/**
 * =============================
 * GET REGISTRY ENTRY (BY WORKSPACE ID)
 * =============================
 */
function getWorkspaceRegistryById(workspaceId) {
  

  const db = getOwnersSheetDb();

  const rows = getDataRows(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  const headers = getHeaders(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  

  const idIndex = headers.indexOf("owner_spreadsheet_id");

  if (idIndex === -1) {
    throw new Error(
      "Missing owner_spreadsheet_id column"
    );
  }

  for (let i = 0; i < rows.length; i++) {
    if (rows[i][idIndex] === workspaceId) {
      return rowToObject(headers, rows[i]);
    }
  }

  return null;
}


/**
 * =============================
 * CHECK IF WORKSPACE EXISTS
 * =============================
 */
function workspaceRegistryExists(ownerEmail) {

  const record = getWorkspaceRegistryByEmail(ownerEmail);

  return !!(record && record.owner_spreadsheet_id);
}


/**
 * =============================
 * REGISTER NEW WORKSPACE
 * =============================
 */
function registerWorkspace(ownerEmail, fullname, spreadsheetId) {

  if (!ownerEmail) {
    throw new Error("Owner email is required");
  }

  if (!spreadsheetId) {
    throw new Error("Spreadsheet ID is required");
  }

  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(5000);

    const db = getOwnersSheetDb();

    const existing = findRowByValue(
      db,
      DB_CONFIG.SHEETS.OWNERS,
      "email",
      ownerEmail
    );

    if (existing) {
      throw new Error("Workspace already registered for this owner");
    }

    const owner_id = `${ID_PREFIX.OWNER}-${Utilities.getUuid().slice(0, 8)}`;

    appendRow(
      db,
      DB_CONFIG.SHEETS.OWNERS,
      [
        owner_id,
        ownerEmail,
        fullname,
        USER_STATUS.ACTIVE,
        spreadsheetId,
        new Date()
      ]
    );

    return owner_id;

  } finally {
    lock.releaseLock();
  }
}

/**
 * =============================
 * UPDATE WORKSPACE STATUS
 * =============================
 */
function updateWorkspaceStatus(ownerEmail, status) {

  const db = getOwnersSheetDb();

  const sheet = getSheet(db, DB_CONFIG.SHEETS.OWNERS);
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];

  const emailIndex = headers.indexOf("email");
  const statusIndex = headers.indexOf("status");

  for (let i = 1; i < rows.length; i++) {

    if (rows[i][emailIndex] === ownerEmail) {
      sheet.getRange(i + 1, statusIndex + 1).setValue(status);
      return true;
    }
  }

  throw new Error("Workspace registry entry not found");
}


/**
 * =============================
 * LIST ALL WORKSPACES
 * =============================
 */
function listAllWorkspaces() {

  const db = getOwnersSheetDb();

  const rows = getDataRows(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  const headers = getHeaders(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  return rows.map(row =>
    rowToObject(headers, row)
  );
}


/**
 * =============================
 * VALIDATE REGISTRY CONSISTENCY
 * =============================
 */
function validateWorkspaceRegistry() {

  const workspaces = listAllWorkspaces();

  if (!workspaces.length) {
    return true;
  }

  workspaces.forEach(ws => {

    if (!ws.owner_spreadsheet_id) {
      throw new Error(`Invalid workspace entry for ${ws.email}`);
    }

    try {
      SpreadsheetApp.openById(ws.owner_spreadsheet_id);
    } catch (e) {
      throw new Error(`Broken workspace reference: ${ws.email}`);
    }
  });

  return true;
}


/**
 * =============================
 * RESOLVE OWNER WORKSPACE
 * =============================
 */
function resolveOwnerWorkspace(ownerEmail) {

  const db = getOwnersSheetDb();

  const result = findRowByValue(
    db,
    DB_CONFIG.SHEETS.OWNERS,
    "email",
    ownerEmail
  );

  if (!result) return null;

  const headers = getHeaders(
    db,
    DB_CONFIG.SHEETS.OWNERS
  );

  const owner = rowToObject(headers, result.data);

  return {
    owner_id: owner.owner_id,
    email: owner.email,
    name: owner.name,
    workspaceId: owner.owner_spreadsheet_id,
    status: owner.status
  };
}

function resolveEmployeeSession(userObj) {
  return {
    role: userObj.role,
    email: userObj.email,
    user_id: userObj.user_id,
    status: userObj.status,
    owner_spreadsheet_id: userObj.owner_spreadsheet_id || null
  };
}