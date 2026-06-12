/**
 * =====================================================
 * INVITE SERVICE (STATE MACHINE CONTROLLED)
 * =====================================================
 *
 * Responsibilities:
 * - Validate authorized email
 * - Create invite
 * - Enforce invite state transitions
 * - Handle acceptance flow
 * - Trigger OWNER workspace initialization
 */


/**
 * =============================
 * CREATE INVITE (OWNER / HR ONLY)
 * =============================
 */
function createInvite(email, fullname, role) {

  const auth = findAuthorizedEmail(email);

  if (!auth) {
    throw new Error("Email not authorized in master list");
  }

  const inviteId = `${ID_PREFIX.INVITE}-${new Date().getTime()}`;
  const token = Utilities.getUuid().replace(/-/g, "").slice(0, INVITE_CONFIG.TOKEN_LENGTH);

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + INVITE_CONFIG.EXPIRY_HOURS * 60 * 60 * 1000
  );

  const row = [
    inviteId,
    email,
    fullname,
    role,
    token,
    INVITE_STATE.PENDING,
    expiresAt,
    now,
    ""
  ];

  appendRow(DB_CONFIG.SHEETS.INVITES, row);

  transitionInviteState(inviteId, INVITE_TRANSITIONS.send);

  return { inviteId, token };
}


/**
 * =============================
 * ACCEPT INVITE (ENTRY POINT)
 * =============================
 */
function acceptInvite(token) {

  const invite = findInviteByToken(token);

  if (!invite) {
    throw new Error("Invalid invite token");
  }

  const headers = getHeaders(DB_CONFIG.SHEETS.INVITES);
  const data = rowToObject(headers, invite.data);

  validateInviteState(data);

  transitionInviteByToken(token, INVITE_TRANSITIONS.accept);

  const role = data.role;

  if (role === USER_ROLES.OWNER) {
    return handleOwnerOnboarding(data);
  }

  return handleNonOwnerOnboarding(data);
}


/**
 * =============================
 * OWNER ONBOARDING FLOW
 * =============================
 */
function handleOwnerOnboarding(inviteData) {

  const owner_id = `${ID_PREFIX.OWNER}-${Utilities.getUuid().slice(0, 8)}`;

  const workspaceId = createOwnerWorkspace(inviteData.email);

  appendRow(DB_CONFIG.SHEETS.OWNERS, [
    owner_id,
    inviteData.email,
    inviteData.fullname,
    USER_STATUS.ACTIVE,
    workspaceId,
    new Date()
  ]);

  return {
    status: "owner_initialized",
    workspaceId
  };
}


/**
 * =============================
 * NON-OWNER ONBOARDING
 * =============================
 */
function handleNonOwnerOnboarding(inviteData) {

  const user_id = `${ID_PREFIX.USER}-${Utilities.getUuid().slice(0, 8)}`;

  appendRow(DB_CONFIG.SHEETS.USERS, [
    user_id,
    inviteData.email,
    "", // password later
    inviteData.fullname,
    inviteData.role,
    "", // workspace id assigned later
    new Date(),
    USER_STATE.ACTIVE
  ]);

  return {
    status: "user_activated"
  };
}


/**
 * =============================
 * WORKSPACE CREATION (OWNER)
 * =============================
 */
function createOwnerWorkspace(ownerEmail) {

  const db = SpreadsheetApp.create(`Workspace - ${ownerEmail}`);

  const ssId = db.getId();

  Object.values(OWNER_WORKSPACE.SHEETS).forEach(sheetName => {
    const sheet = db.insertSheet(sheetName);
    sheet.clear();
  });

  initializeOwnerSheets(ssId);

  return ssId;
}


/**
 * =============================
 * INITIALIZE OWNER SHEETS
 * =============================
 */
function initializeOwnerSheets(spreadsheetId) {

  const ss = SpreadsheetApp.openById(spreadsheetId);

  const setup = {
    [OWNER_WORKSPACE.SHEETS.USERS]: OWNER_USERS_SCHEMA.HEADERS,
    [OWNER_WORKSPACE.SHEETS.DEPARTMENTS]: DEPARTMENTS_SCHEMA.HEADERS,
    [OWNER_WORKSPACE.SHEETS.SHIFTS]: SHIFTS_SCHEMA.HEADERS,
    [OWNER_WORKSPACE.SHEETS.TIME_LOGS]: TIME_LOGS_SCHEMA.HEADERS
  };

  Object.entries(setup).forEach(([sheetName, headers]) => {
    const sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
    sheet.clear();
    sheet.appendRow(headers);
  });

  return true;
}


/**
 * =============================
 * STATE VALIDATION
 * =============================
 */
function validateInviteState(invite) {

  if (invite.status === INVITE_STATE.EXPIRED) {
    throw new Error("Invite already expired");
  }

  if (invite.status === INVITE_STATE.REVOKED) {
    throw new Error("Invite revoked");
  }

  if (invite.status === INVITE_STATE.ACCEPTED) {
    throw new Error("Invite already used");
  }

  return true;
}


/**
 * =============================
 * TRANSITION HELPERS
 * =============================
 */
function transitionInviteState(inviteId, transition) {

  const sheet = getSheet(DB_CONFIG.SHEETS.INVITES);

  const rows = sheet.getDataRange().getValues();
  const headers = rows[0];

  const statusIndex = headers.indexOf("status");
  const idIndex = headers.indexOf("invite_id");

  for (let i = 1; i < rows.length; i++) {

    if (rows[i][idIndex] === inviteId) {
      sheet.getRange(i + 1, statusIndex + 1)
        .setValue(transition.to);
      return true;
    }
  }

  throw new Error("Invite not found for transition");
}


/**
 * =============================
 * TRANSITION BY TOKEN
 * =============================
 */
function transitionInviteByToken(token, transition) {

  const invite = findInviteByToken(token);

  if (!invite) {
    throw new Error("Invite not found");
  }

  const sheet = getSheet(DB_CONFIG.SHEETS.INVITES);

  const headers = getHeaders(DB_CONFIG.SHEETS.INVITES);
  const statusIndex = headers.indexOf("status");

  sheet.getRange(invite.rowNumber, statusIndex + 1)
    .setValue(transition.to);

  return true;
}