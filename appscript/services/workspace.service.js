/**
 * =====================================================
 * WORKSPACE SERVICE
 * Multi-Tenant Owner Workspace Generator
 * =====================================================
 */


/**
 * =============================
 * CREATE OWNER WORKSPACE
 * =============================
 */
function createOwnerWorkspace(ownerEmail) {

  const auth = findAuthorizedEmail(ownerEmail);

  if (!auth) {
    throw new Error(
      "Owner email is not authorized"
    );
  }

  const headers = getHeaders(
    getMasterDatabase(),
    DB_CONFIG.SHEETS.AUTHORIZED_EMAILS
  );

  const authorizedUser = rowToObject(
    headers,
    auth.data
  );

  if (authorizedUser.role !== USER_ROLES.OWNER) {
    throw new Error(
      "Only OWNER accounts can create workspaces"
    );
  }

  if (authorizedUser.status !== USER_STATUS.ACTIVE) {
    throw new Error(
      "Owner account is not active"
    );
  }

  if (workspaceRegistryExists(ownerEmail)) {
    throw new Error(
      "Workspace already registered for this owner"
    );
  }

  const fullName =
    authorizedUser.fullname;

  const db = SpreadsheetApp.create(
    `Workspace - ${fullName}`
  );
  
  const spreadsheetId = db.getId();
  
  try {    
    
    initializeOwnerSheets(db);
    
    seedOwnerWorkspace(
      db,
      ownerEmail,
      fullName
    );

    registerWorkspace(
      ownerEmail,
      fullName,
      spreadsheetId
    );

  } catch (e) {

    DriveApp
      .getFileById(spreadsheetId)
      .setTrashed(true);

    throw e;
  }

  return spreadsheetId;
}

/**
 * =============================
 * INITIALIZE OWNER SHEETS
 * =============================
 */
function initializeOwnerSheets(db) {

  const sheets = OWNER_WORKSPACE.SHEETS;

  Object.values(sheets).forEach(sheetName => {
    applyHeaders(db, sheetName, getDefaultHeaders(sheetName));
  });
}


/**
 * =============================
 * DEFAULT HEADERS RESOLVER
 * =============================
 */
function getDefaultHeaders(sheetName) {

  switch (sheetName) {

    case OWNER_WORKSPACE.SHEETS.USERS:
      return OWNER_USERS_SCHEMA.HEADERS;

    case OWNER_WORKSPACE.SHEETS.DEPARTMENTS:
      return DEPARTMENTS_SCHEMA.HEADERS;

    case OWNER_WORKSPACE.SHEETS.SHIFTS:
      return SHIFTS_SCHEMA.HEADERS;

    case OWNER_WORKSPACE.SHEETS.ATTENDANCE_INDEX:
      return ATTENDANCE_SCHEMA.HEADERS;

    case OWNER_WORKSPACE.SHEETS.TIME_LOGS:
      return TIME_LOGS_SCHEMA.HEADERS;

    default:
      return [];
  }
}


/**
 * =============================
 * SEED OWNER WORKSPACE
 * =============================
 */
function seedOwnerWorkspace(db, ownerEmail, ownerName) {

  const usersSheet = OWNER_WORKSPACE.SHEETS.USERS;

  appendRow(db, usersSheet, [
    "USR-OWNER-1",
    ownerEmail,
    ownerName,
    USER_ROLES.OWNER,
    USER_STATUS.ACTIVE,
    new Date()
  ]);

  // Optional: default department
  appendRow(db, OWNER_WORKSPACE.SHEETS.DEPARTMENTS, [
    "DEPT-1",
    "General",
    ownerEmail,
    USER_STATUS.ACTIVE,
    new Date()
  ]);

  // Seed default shifts
  SHIFTS_SCHEMA.DEFAULT_SHIFTS.forEach((shift, index) => {
    appendRow(db, OWNER_WORKSPACE.SHEETS.SHIFTS, [
      `SHIFT-${index + 1}`,
      shift.shift_name,
      shift.start_time,
      shift.end_time,
      shift.grace_period_minutes,
      USER_STATUS.ACTIVE
    ]);
  });
}


function bootstrapOwnersFromAuthorizedList() {

  const db = getMasterDatabase();

  const rows = getDataRows(
    db,
    DB_CONFIG.SHEETS.AUTHORIZED_EMAILS
  );

  const headers = getHeaders(
    db,
    DB_CONFIG.SHEETS.AUTHORIZED_EMAILS
  );

  const emailIndex = headers.indexOf("email");
  const roleIndex = headers.indexOf("role");
  const statusIndex = headers.indexOf("status");

  for (let i = 0; i < rows.length; i++) {

    const email = rows[i][emailIndex];
    const role = rows[i][roleIndex];
    const status = rows[i][statusIndex];

    if (!email) continue;

    if (
      role === USER_ROLES.OWNER &&
      status === USER_STATUS.ACTIVE
    ) {

      const existing = getWorkspaceRegistryByEmail(email);

      if (!existing) {
        Logger.log(`Bootstrapping owner workspace: ${email}`);

        createOwnerWorkspace(email);
      }
    }
  }
}