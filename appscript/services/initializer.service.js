/**
 * =====================================================
 * INITIALIZER SERVICE
 * SYSTEM BOOTSTRAP (MASTER + VALIDATION ONLY)
 * =====================================================
 */

/**
 * Initialize Master System Only
 * (Workspace creation is handled separately per-owner)
 */
function initializeSystem() {

  initializeMasterSheets();

  validateMasterDatabase();

  validateMasterOwners();

  bootstrapOwnersFromAuthorizedList();

  validateWorkspaceRegistry();

  Logger.log("System initialization completed.");

  return true;
}
/**
 * =============================
 * MASTER DB INITIALIZATION
 * =============================
 */
function initializeMasterSheets() {

  const masterDb = getMasterDatabase();

  applyHeaders(masterDb,
    AUTHORIZED_EMAILS_SCHEMA.SHEET,
    AUTHORIZED_EMAILS_SCHEMA.HEADERS
  );

  applyHeaders(masterDb,
    INVITES_SCHEMA.SHEET,
    INVITES_SCHEMA.HEADERS
  );

  applyHeaders(masterDb,
    OWNERS_SCHEMA.SHEET,
    OWNERS_SCHEMA.HEADERS
  );

  applyHeaders( masterDb,
  MASTER_USERS_SCHEMA.SHEET,
  MASTER_USERS_SCHEMA.HEADERS
);

}

/**
 * =============================
 * VALIDATE MASTER OWNERS
 * =============================
 * Ensures at least 1 owner exists in system
 */
function validateMasterOwners() {

  const rows = getDataRows(getMasterDatabase(), DB_CONFIG.SHEETS.OWNERS);

  if (!rows || rows.length === 0) {
    Logger.log("WARNING: No owners registered in system.");
    return false;
  }

  const headers = getHeaders(getMasterDatabase(), DB_CONFIG.SHEETS.OWNERS);
  const statusIndex = headers.indexOf("status");

  if (statusIndex === -1) {
    throw new Error("Owners schema missing 'status' column.");
  }

  const activeOwnerExists = rows.some(r => r[statusIndex] === USER_STATUS.ACTIVE);

  if (!activeOwnerExists) {
    Logger.log("WARNING: No active owner found.");
  }

  return activeOwnerExists;
}

/**
 * =============================
 * VALIDATE MASTER DB STRUCTURE
 * =============================
 */
function validateMasterDatabase() {

  const requiredSheets = [
    DB_CONFIG.SHEETS.AUTHORIZED_EMAILS,
    DB_CONFIG.SHEETS.INVITES,
    DB_CONFIG.SHEETS.OWNERS,
    DB_CONFIG.SHEETS.USERS,
  ];

  requiredSheets.forEach(sheetName => {
    const sheet = getSheet(getMasterDatabase(), sheetName);

    if (!sheet) {
      throw new Error(`Missing master sheet: ${sheetName}`);
    }
  });

  return true;
}