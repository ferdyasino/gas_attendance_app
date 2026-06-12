function getTodayTimeLogState(workspaceId, userId) {

  const db = getOwnerDatabase(workspaceId);

  const dateKey = formatDateKey(new Date());

  const state = getUserDailyState(db, userId, dateKey);

  return {
    success: true,
    state
  };
}

function getTodayStatesForWorkspace(workspaceId, userIds) {

  const cache = CacheService.getScriptCache();
  const dateKey = formatDateKey(new Date());

  return userIds.map(userId => {

    const key = `STATE_${workspaceId}_${userId}_${dateKey}`;
    const value = cache.get(key);

    if (!value) return null;

    return {
      userId,
      state: JSON.parse(value)
    };
  }).filter(Boolean);
}

function registerCacheKey(key) {
  const props = PropertiesService.getScriptProperties();

  const raw = props.getProperty("CACHE_KEYS");
  const keys = raw ? JSON.parse(raw) : [];

  if (!keys.includes(key)) {
    keys.push(key);
    props.setProperty("CACHE_KEYS", JSON.stringify(keys));
  }
}

function getAllCachedStates() {

  const cache = CacheService.getScriptCache();
  const props = PropertiesService.getScriptProperties();

  const raw = props.getProperty("CACHE_KEYS");
  if (!raw) return [];

  let keys = JSON.parse(raw);
  const validKeys = [];
  const results = [];

  keys.forEach(key => {

    const value = cache.get(key);

    if (!value) {
      return;
    }

    validKeys.push(key);

    try {
      results.push({
        key,
        state: JSON.parse(value)
      });
    } catch (e) {
      // corrupted cache → ignore
    }
  });

  props.setProperty("CACHE_KEYS", JSON.stringify(validKeys));

  return results;
}

function clearCacheKey(key) {
  const cache = CacheService.getScriptCache();
  cache.remove(key);
}

function clearUserCache(user_id) {

  const cache = CacheService.getScriptCache();
  const props = PropertiesService.getScriptProperties();

  const raw = props.getProperty("CACHE_KEYS");
  if (!raw) return;

  const keys = JSON.parse(raw);

  const remaining = [];

  keys.forEach(key => {

    if (key.startsWith(`STATE_${user_id}_`)) {
      cache.remove(key);
    } else {
      remaining.push(key);
    }
  });

  props.setProperty("CACHE_KEYS", JSON.stringify(remaining));
}

function clearAllCache() {

  const cache = CacheService.getScriptCache();
  const props = PropertiesService.getScriptProperties();

  const raw = props.getProperty("CACHE_KEYS");

  if (!raw) {
    return {
      success: true,
      message: "No cache keys found"
    };
  }

  const keys = JSON.parse(raw);

  let removed = 0;

  keys.forEach(key => {
    cache.remove(key);
    removed++;
  });

  // reset registry
  props.deleteProperty("CACHE_KEYS");

  return {
    success: true,
    cleared: removed
  };
}

function clearAllCacheSafe() {

  const cache = CacheService.getScriptCache();
  const props = PropertiesService.getScriptProperties();

  const raw = props.getProperty("CACHE_KEYS");
  const keys = raw ? JSON.parse(raw) : [];

  keys.forEach(k => cache.remove(k));

  // extra safety: reset registry
  props.deleteProperty("CACHE_KEYS");

  return {
    success: true,
    cleared: keys.length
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

  registerCacheKey(key);
}