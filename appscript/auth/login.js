
/**
 * =====================================================
 * RESOLVE LOGIN
 * =====================================================
 *
 * Flow:
 * 1. Check AUTHORIZED_EMAILS (OWNER bootstrap)
 * 2. If OWNER → ensure workspace exists → return OWNER session
 * 3. If not OWNER → search MASTER_USERS
 * 4. If not found → scan OWNER WORKSPACES
 * 5. If still not found → reject login
 */
function resolveLogin(email) {

  initializeSystem();

  const masterDb = getMasterDatabase();

  // =====================================================
  // 1. CHECK AUTHORIZED EMAILS (OWNER PATH)
  // =====================================================
  const auth = findAuthorizedEmail(email);

  if (auth) {

    const headers = getHeaders(
      masterDb,
      DB_CONFIG.SHEETS.AUTHORIZED_EMAILS
    );

    const authUser = rowToObject(headers, auth.data);

    // OWNER LOGIN FLOW
    if (authUser.role === USER_ROLES.OWNER) {

      let registry = getWorkspaceRegistryByEmail(email);

      // auto-bootstrap workspace if missing
      if (!registry) {
        const spreadsheetId = createOwnerWorkspace(
          email,
          authUser.fullname
        );

        registry = getWorkspaceRegistryByEmail(email);
      }

      return {
        role: USER_ROLES.OWNER,
        email,
        name: authUser.fullname,
        owner_id: registry.owner_id,
        workspaceId: registry.owner_spreadsheet_id,
        status: registry.status
      };
    }
  }

  // =====================================================
  // 2. CHECK MASTER USERS (FAST PATH)
  // =====================================================
  const masterUser = findRowByValue(
    masterDb,
    MASTER_USERS_SCHEMA.SHEET,
    "email",
    email
  );

  if (masterUser) {

    const headers = getHeaders(
      masterDb,
      MASTER_USERS_SCHEMA.SHEET
    );

    const userObj = rowToObject(headers, masterUser.data);

    if (userObj.status !== USER_STATUS.ACTIVE) {
      return null;
    }

    return resolveEmployeeSession(userObj);
  }

  // =====================================================
  // 3. FALLBACK: SCAN ALL OWNER WORKSPACES
  // =====================================================
  const owners = listAllWorkspaces();

  for (let i = 0; i < owners.length; i++) {

    const ws = owners[i];

    const ownerDb = getOwnerDatabase(ws.owner_spreadsheet_id);

    const found = findRowByValue(
      ownerDb,
      OWNER_WORKSPACE.SHEETS.USERS,
      "email",
      email
    );

    if (found) {

      const headers = getHeaders(
        ownerDb,
        OWNER_WORKSPACE.SHEETS.USERS
      );

      const userObj = rowToObject(headers, found.data);

      if (userObj.status !== USER_STATUS.ACTIVE) {
        return null;
      }

      // sync into MASTER_USERS
      syncUserToMasterFromOwner(
        ws.owner_spreadsheet_id,
        email
      );

      return resolveEmployeeSession({
        ...userObj,
        owner_spreadsheet_id: ws.owner_spreadsheet_id
      });
    }
  }

  // =====================================================
  // 4. NOT FOUND
  // =====================================================
  return null;
}

/**
 * =====================================================
 * RESOLVE USER ID BY EMAIL
 * =====================================================
 *
 * Search order:
 * 1. MASTER_USERS
 * 2. OWNER WORKSPACES
 *
 * Returns:
 * {
 *   user_id,
 *   email,
 *   role,
 *   owner_spreadsheet_id
 * }
 */
function resolveUserByEmail(email) {

  if (!email) {
    throw new Error("Email is required");
  }

  const login = resolveLogin(email);

  if (!login) {
    return null;
  }

  // OWNER LOGIN
  if (
    login.role === USER_ROLES.OWNER &&
    login.ownerId
  ) {
    return {
      user_id: login.ownerId,
      email: login.email,
      role: login.role,
      owner_spreadsheet_id: login.workspaceId
    };
  }

  // EMPLOYEE LOGIN
  const db = getOwnerDatabase(owner_spreadsheet_id);

  const row = findRowByValue(
    db,
    MASTER_USERS_SCHEMA.SHEET,
    "email",
    email
  );

  if (!row) {
    return null;
  }

  const headers = getHeaders(
    db,
    MASTER_USERS_SCHEMA.SHEET
  );

  const user = rowToObject(
    headers,
    row.data
  );

  return {
    user_id: user.user_id,
    email: user.email,
    role: user.role,
    owner_spreadsheet_id: user.owner_spreadsheet_id
  };
}