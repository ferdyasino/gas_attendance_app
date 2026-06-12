/**
 * =====================================================
 * SHEET REPOSITORY
 * Centralized Google Sheets Access Layer
 * MASTER + OWNER MULTI-TENANT SAFE VERSION
 * =====================================================
 */


/**
 * =============================
 * MASTER DATABASE ACCESS
 * =============================
 */
function getMasterDatabase() {
  return SpreadsheetApp.openById(DB_CONFIG.SPREADSHEET_ID);
}


/**
 * =============================
 * OWNER DATABASE ACCESS
 * =============================
 */
function getOwnerDatabase(owner_spreadsheet_id) {
  if (!owner_spreadsheet_id || typeof owner_spreadsheet_id !== "string") {
    throw new Error("Invalid owner_spreadsheet_id");
  }

  return SpreadsheetApp.openById(owner_spreadsheet_id);
}


/**
 * =============================
 * CORE SHEET ACCESS (SAFE)
 * =============================
 */
function getSheet(db, sheetName) {

  removeDefaultSheets(db);

  const sheet = db.getSheetByName(sheetName);

  if (!sheet) {
    throw new Error(`Sheet not found: ${sheetName}`);
  }

  return sheet;
}


/**
 * =============================
 * SHEET CREATION (SAFE)
 * =============================
 */
function createSheetIfMissing(db, sheetName) {

  let sheet = db.getSheetByName(sheetName);

  if (!sheet) {
    sheet = db.insertSheet(sheetName);
  }

  return sheet;
}


/**
 * =============================
 * HEADER MANAGEMENT (SAFE BOOTSTRAP)
 * =============================
 */
function applyHeaders(db, sheetName, headers) {
  const sheet = createSheetIfMissing(db, sheetName);

  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];

  const isEmpty = firstRow.every(cell => cell === "" || cell === null);

  if (sheet.getLastRow() === 0 || isEmpty) {
    sheet.clear();
    sheet.appendRow(headers);
  }

  return true;
}


/**
 * =============================
 * CORE READ OPERATIONS
 * =============================
 */
function getAllRows(db, sheetName) {
  const sheet = getSheet(db, sheetName);
  return sheet.getDataRange().getValues();
}

function getHeaders(db, sheetName) {
  const rows = getAllRows(db, sheetName);
  return rows.length ? rows[0] : [];
}

function getDataRows(db, sheetName) {
  const rows = getAllRows(db, sheetName);
  return rows.slice(1);
}

function getLastRow(db, sheetName) {
  return getSheet(db, sheetName).getLastRow();
}


/**
 * =============================
 * WRITE OPERATIONS
 * =============================
 */
function appendRow(db, sheetName, rowData) {
  const sheet = getSheet(db, sheetName);
  sheet.appendRow(rowData);
  return true;
}

function updateCell(db, sheetName, row, column, value) {
  const sheet = getSheet(db, sheetName);
  sheet.getRange(row, column).setValue(value);
  return true;
}

function updateRow(db, sheetName, rowNumber, rowData) {
  const sheet = getSheet(db, sheetName);

  sheet.getRange(
    rowNumber,
    1,
    1,
    rowData.length
  ).setValues([rowData]);

  return true;
}

function deleteRow(db, sheetName, rowNumber) {
  const sheet = getSheet(db, sheetName);
  sheet.deleteRow(rowNumber);
  return true;
}

function removeDefaultSheets(db) {

  const sheets = db.getSheets();

  if (sheets.length <= 1) return;

  sheets.forEach(sheet => {
    const name = sheet.getName().toLowerCase();

    if (name.includes("sheet1") || name.includes("sheet")) {
      if (db.getSheets().length > 1) {
        db.deleteSheet(sheet);
      }
    }
  });
}


/**
 * =============================
 * COLUMN UTIL (SAFE)
 * =============================
 */
function getColumnIndex(headers, columnName) {
  const index = headers.indexOf(columnName);

  if (index === -1) {
    throw new Error(`Missing column: ${columnName}`);
  }

  return index;
}


/**
 * =============================
 * SEARCH OPERATIONS
 * =============================
 */
function findRowByValue(db, sheetName, columnName, value) {
  const rows = getAllRows(db, sheetName);

  if (!rows.length) return null;

  const headers = rows[0];
  const columnIndex = getColumnIndex(headers, columnName);

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][columnIndex] === value) {
      return {
        rowNumber: i + 1,
        data: rows[i]
      };
    }
  }

  return null;
}


/**
 * =============================
 * MULTI-CONDITION SEARCH
 * =============================
 */
function findRowByConditions(db, sheetName, conditions) {
  const rows = getAllRows(db, sheetName);

  if (!rows.length) return null;

  const headers = rows[0];

  for (let i = 1; i < rows.length; i++) {
    let match = true;

    for (const [key, value] of Object.entries(conditions)) {
      const columnIndex = getColumnIndex(headers, key);

      if (rows[i][columnIndex] !== value) {
        match = false;
        break;
      }
    }

    if (match) {
      return {
        rowNumber: i + 1,
        data: rows[i]
      };
    }
  }

  return null;
}


/**
 * =============================
 * MASTER FINDERS
 * =============================
 */
// function findMasterUserByEmail(email) {
//   return findRowByValue(
//     getMasterDatabase(),
//     DB_CONFIG.SHEETS.USERS,
//     "email",
//     email
//   );
// }

function findMasterUserByEmail(email) {
  return findRowByValue(
    getMasterDatabase(),
    MASTER_USERS_SCHEMA.SHEET,
    "email",
    email
  );
}

function findAuthorizedEmail(email) {
  return findRowByValue(
    getMasterDatabase(),
    DB_CONFIG.SHEETS.AUTHORIZED_EMAILS,
    "email",
    email
  );
}

function findInviteByToken(token) {
  return findRowByValue(
    getMasterDatabase(),
    DB_CONFIG.SHEETS.INVITES,
    "token",
    token
  );
}


/**
 * =============================
 * OBJECT MAPPER
 * =============================
 */
function rowToObject(headers, row) {
  const obj = {};

  headers.forEach((header, index) => {
    obj[header] = row[index];
  });

  return obj;
}


/**
 * =============================
 * MASTER USER OBJECT
 * =============================
 */
function findMasterUserObjectByEmail(email) {
  const result = findMasterUserByEmail(email);

  if (!result) return null;

  const headers = getHeaders(
    getMasterDatabase(),
    DB_CONFIG.SHEETS.USERS
  );

  return rowToObject(headers, result.data);
}


/**
 * =============================
 * EXISTS CHECKERS
 * =============================
 */
function emailExists(db, sheetName, email) {
  return !!findRowByValue(db, sheetName, "email", email);
}

function inviteExists(token) {
  return !!findInviteByToken(token);
}

/**
 * =====================================================
 * MASTER USERS SYNC FROM OWNER WORKSPACE
 * =====================================================
 */

/**
 * Sync user from OWNER workspace → MASTER_USERS index
 * Called during login
 */
function syncUserToMasterFromOwner(owner_spreadsheet_id, email) {

  const ownerDb = getOwnerDatabase(owner_spreadsheet_id);

  const ownerUser =
    findOwnerUserByEmail(
      owner_spreadsheet_id,
      email
    );

  // 1. If user does NOT exist in owner workspace → stop
  if (!ownerUser) {
    return null;
  }

  const ownerHeaders = getHeaders(
    ownerDb,
    OWNER_WORKSPACE.SHEETS.USERS
  );

  const userObj = rowToObject(ownerHeaders, ownerUser.data);
  
  if (userObj.status !== USER_STATUS.ACTIVE) {
    return null;
  }

  const masterDb = getMasterDatabase();

  // 2. Check if already exists in MASTER_USERS
  const existing = findRowByValue(
    masterDb,
    MASTER_USERS_SCHEMA.SHEET,
    "email",
    email
  );

  if (existing) {
    if (existing) {

      const headers = getHeaders(
        masterDb,
        MASTER_USERS_SCHEMA.SHEET
      );

      updateRow(
        masterDb,
        MASTER_USERS_SCHEMA.SHEET,
        existing.rowNumber,
        [
          userObj.email,
          userObj.role,
          owner_spreadsheet_id,
          userObj.user_id,
          userObj.status,
          new Date()
        ]
      );

      return userObj;
    }
  }


  // 3. Insert into MASTER_USERS index
  appendRow(masterDb, MASTER_USERS_SCHEMA.SHEET, [
    userObj.email,
    userObj.role,
    owner_spreadsheet_id,
    userObj.user_id,
    userObj.status,
    new Date()
  ]);

  return userObj;
}

function findOwnerUserByEmail(
  owner_spreadsheet_id,
  email
) {

  return findRowByValue(
    getOwnerDatabase(owner_spreadsheet_id),
    OWNER_WORKSPACE.SHEETS.USERS,
    "email",
    email
  );
}

