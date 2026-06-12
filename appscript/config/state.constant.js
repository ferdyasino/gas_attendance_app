/**
 * =====================================================
 * ATTENDANCE & PAYROLL SYSTEM
 * STATE CONSTANTS (SYSTEM LIFECYCLE RULES)
 * =====================================================
 */


/**
 * =============================
 * INVITE STATE MACHINE
 * =============================
 *
 * Controls lifecycle of invitation links.
 * Used by invite.service.gs
 */
const INVITE_STATE = {
  PENDING: "pending",      // created but not sent
  SENT: "sent",            // email sent to user
  ACCEPTED: "accepted",    // user clicked + validated
  EXPIRED: "expired",      // past expiry time
  REVOKED: "revoked"       // manually disabled
};


/**
 * INVITE TRANSITIONS (RULES)
 *
 * Defines allowed state changes only.
 */
const INVITE_TRANSITIONS = {
  send: {
    from: INVITE_STATE.PENDING,
    to: INVITE_STATE.SENT
  },

  accept: {
    from: INVITE_STATE.SENT,
    to: INVITE_STATE.ACCEPTED
  },

  expire: {
    from: [INVITE_STATE.PENDING, INVITE_STATE.SENT],
    to: INVITE_STATE.EXPIRED
  },

  revoke: {
    from: [INVITE_STATE.PENDING, INVITE_STATE.SENT],
    to: INVITE_STATE.REVOKED
  }
};


/**
 * =============================
 * USER STATE MACHINE
 * =============================
 */
const USER_STATE = {
  PENDING: "pending",      // exists in Authorized Emails only
  ACTIVE: "active",        // fully onboarded in workspace
  SUSPENDED: "suspended",  // disabled access
  ARCHIVED: "archived"     // removed from active system
};


/**
 * =============================
 * USER STATE TRANSITIONS
 * =============================
 */
const USER_TRANSITIONS = {
  activate: {
    from: USER_STATE.PENDING,
    to: USER_STATE.ACTIVE
  },

  suspend: {
    from: USER_STATE.ACTIVE,
    to: USER_STATE.SUSPENDED
  },

  restore: {
    from: USER_STATE.SUSPENDED,
    to: USER_STATE.ACTIVE
  },

  archive: {
    from: [USER_STATE.ACTIVE, USER_STATE.SUSPENDED],
    to: USER_STATE.ARCHIVED
  }
};


/**
 * =============================
 * WORKSPACE STATE (PER OWNER)
 * =============================
 *
 * Each OWNER gets a dedicated spreadsheet system.
 */
const WORKSPACE_STATE = {
  NOT_CREATED: "not_created",
  INITIALIZING: "initializing",
  ACTIVE: "active",
  FAILED: "failed"
};


/**
 * WORKSPACE TRANSITIONS
 */
const WORKSPACE_TRANSITIONS = {
  startInit: {
    from: WORKSPACE_STATE.NOT_CREATED,
    to: WORKSPACE_STATE.INITIALIZING
  },

  success: {
    from: WORKSPACE_STATE.INITIALIZING,
    to: WORKSPACE_STATE.ACTIVE
  },

  fail: {
    from: WORKSPACE_STATE.INITIALIZING,
    to: WORKSPACE_STATE.FAILED
  }
};


/**
 * =============================
 * SYSTEM GLOBAL STATE
 * =============================
 *
 * Master-level system health state.
 */
const SYSTEM_STATE = {
  BOOTING: "booting",
  ACTIVE: "active",
  DEGRADED: "degraded",
  MAINTENANCE: "maintenance",
  FAILED: "failed"
};


/**
 * SYSTEM TRANSITIONS
 */
const SYSTEM_TRANSITIONS = {
  boot: {
    from: SYSTEM_STATE.BOOTING,
    to: SYSTEM_STATE.ACTIVE
  },

  degrade: {
    from: SYSTEM_STATE.ACTIVE,
    to: SYSTEM_STATE.DEGRADED
  },

  repair: {
    from: SYSTEM_STATE.DEGRADED,
    to: SYSTEM_STATE.ACTIVE
  },

  maintenance: {
    from: [SYSTEM_STATE.ACTIVE, SYSTEM_STATE.DEGRADED],
    to: SYSTEM_STATE.MAINTENANCE
  }
};