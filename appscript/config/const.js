/**
 * =====================================================
 * ATTENDANCE & PAYROLL SYSTEM
 * GLOBAL CONSTANTS (SOURCE OF TRUTH)
 * =====================================================
 */


/**
 * =============================
 * CORE APP CONFIG
 * =============================
 */
const APP_CONFIG = {
  NAME: "Attendance & Payroll System",
  TIMEZONE: "Asia/Manila",
  DEFAULT_ROLE: "employee"
};


/**
 * =============================
 * DATABASE CONFIG (MASTER DB ONLY)
 * =============================
 */
const DB_CONFIG = {
  SPREADSHEET_ID: "1YQJGlNZamkMwO-04VyoqDHa0GL8Ip_-C93LJWDl13aU",

  SHEETS: {
    AUTHORIZED_EMAILS: "Authorized_Emails",
    INVITES: "Invites",
    OWNERS: "Owners",
    USERS: "Users"
  }
};


/**
 * =============================
 * AUTH CONFIG
 * =============================
 */
const AUTH_CONFIG = {
  SESSION_DURATION_MINUTES: 60,
  ALLOW_GUEST_ACCESS: false,
  TOKEN_PARAM: "token",
  EMAIL_PARAM: "email"
};


/**
 * =============================
 * INVITE CONFIG
 * =============================
 */
const INVITE_CONFIG = {
  EXPIRY_HOURS: 48,
  TOKEN_LENGTH: 32
};


/**
 * =============================
 * USER ROLES
 * =============================
 */
const USER_ROLES = {
  OWNER: "owner",
  HR: "hr",
  EMPLOYEE: "employee"
};


/**
 * =============================
 * USER STATUS
 * =============================
 */
const USER_STATUS = {
  PENDING: "pending",
  ACTIVE: "active",
  INACTIVE: "inactive"
};


/**
 * =============================
 * ROLE PERMISSIONS
 * =============================
 */
const PERMISSIONS = {
  INITIALIZE_SYSTEM: [USER_ROLES.OWNER, USER_ROLES.HR],
  CREATE_ATTENDANCE: [USER_ROLES.OWNER, USER_ROLES.HR],
  MANAGE_USERS: [USER_ROLES.OWNER]
};


/**
 * =============================
 * INVITE STATUS
 * =============================
 */
const INVITE_STATUS = {
  PENDING: "pending",
  USED: "used",
  EXPIRED: "expired"
};


/**
 * =============================
 * ATTENDANCE STATUS
 * =============================
 */
const ATTENDANCE_STATUS = {
  PRESENT: "present",
  ABSENT: "absent",
  LATE: "late",
  ON_LEAVE: "on_leave"
};


/**
 * =============================
 * ATTENDANCE MODES
 * =============================
 */
const ATTENDANCE_MODES = {
  WEEKLY: "weekly",
  BI_MONTHLY: "bi_monthly"
};


/**
 * =============================
 * TIME LOG ACTIONS
 * =============================
 */
const TIME_LOG_ACTIONS = {
  TIME_IN: "time_in",
  TIME_OUT: "time_out",

  BREAK_1_START: "break_1_start",
  BREAK_1_END: "break_1_end",

  BREAK_2_START: "break_2_start",
  BREAK_2_END: "break_2_end",

  BREAK_3_START: "break_3_start",
  BREAK_3_END: "break_3_end",

  LUNCH_START: "lunch_start",
  LUNCH_END: "lunch_end"
};

/**
 * =============================
 * ATTENDANCE SHEET RULES
 * =============================
 */
const ATTENDANCE_RULES = {
  WEEKLY_PREFIX: "W",
  BI_MONTHLY_PREFIX: "BM"
};


/**
 * =============================
 * ID PREFIXES
 * =============================
 */
const ID_PREFIX = {
  USER: "USR",
  INVITE: "INV",
  OWNER: "OWN",
  DEPARTMENT: "DEPT",
  SHIFT: "SHIFT",
  ATTENDANCE: "ATT",
  LOG: "LOG"
};


/**
 * =============================
 * MASTER SCHEMAS
 * =============================
 */

const AUTHORIZED_EMAILS_SCHEMA = {
  SHEET: DB_CONFIG.SHEETS.AUTHORIZED_EMAILS,
  HEADERS: ["email", "fullname", "role", "status", "created_at"]
};

const INVITES_SCHEMA = {
  SHEET: DB_CONFIG.SHEETS.INVITES,
  HEADERS: ["invite_id", "email", "fullname", "role", "token", "status", "expires_at", "created_at", "used_at"]
};

const OWNERS_SCHEMA = {
  SHEET: DB_CONFIG.SHEETS.OWNERS,
  HEADERS: ["owner_id", "email", "name", "status", "owner_spreadsheet_id", "created_at"]
};


/**
 * =============================
 * OWNER WORKSPACE CONFIG
 * =============================
 */
const OWNER_WORKSPACE = {
  SHEETS: {
    USERS: "Users",
    DEPARTMENTS: "Departments",
    SHIFTS: "Shifts",
    ATTENDANCE_INDEX: "Attendance_Index",
    TIME_LOGS: "TimeLogs"
  }
};

const MASTER_USERS_SCHEMA = {
  SHEET: DB_CONFIG.SHEETS.USERS,
  HEADERS: [
    "email",
    "role",
    "owner_spreadsheet_id",
    "user_id",
    "status",
    "created_at"
  ]
};

/**
 * =============================
 * OWNER SCHEMAS (WORKSPACE DB)
 * =============================
 */

const OWNER_USERS_SCHEMA = {
  HEADERS: ["user_id", "email", "fullname", "role", "status", "created_at"]
};

const DEPARTMENTS_SCHEMA = {
  HEADERS: ["department_id", "department_name", "manager_email", "status", "created_at"]
};

const SHIFTS_SCHEMA = {
  HEADERS: ["shift_id", "shift_name", "start_time", "end_time", "grace_period_minutes", "status"],

  DEFAULT_SHIFTS: [
    { shift_name: "Regular", start_time: "08:00", end_time: "17:00", grace_period_minutes: 10 },
    { shift_name: "Morning", start_time: "06:00", end_time: "14:00", grace_period_minutes: 10 },
    { shift_name: "Mid", start_time: "10:00", end_time: "19:00", grace_period_minutes: 10 },
    { shift_name: "Night", start_time: "12:00", end_time: "20:00", grace_period_minutes: 10 }
  ]
};


/**
 * =============================
 * ATTENDANCE TEMPLATE (PER OWNER)
 * =============================
 */
const ATTENDANCE_SCHEMA = {
  PREFIX: "ATT",
  HEADERS: [
    "attendance_id",
    "user_id",
    "email",
    "date",
    "time_in",
    "time_out",
    "status",
    "remarks",
    "shift_id"
  ]
};

const TIME_LOGS_SCHEMA = {
  SHEET: OWNER_WORKSPACE.SHEETS.TIME_LOGS,
  HEADERS: [
    "log_id",
    "user_id",
    "email",
    "action",
    "timestamp",
    "date",
    "shift_id",
    "device_info",
    "location",
    "remarks",
    "created_at"
  ]
};
