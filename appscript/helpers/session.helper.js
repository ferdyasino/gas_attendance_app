function buildSession(user) {
  return {
    user_id: user.user_id || null,
    email: user.email,
    name: user.name || user.fullname || "",
    role: user.role,
    owner_id: user.owner_id || null,
    workspaceId: user.workspaceId || user.owner_spreadsheet_id || null,
    status: user.status,
    source: user.source || "system"
  };
}

function getSessionUser(e) {

  const sid = e?.parameter?.sid;
  if (!sid) return null;

  const cache = CacheService.getDocumentCache();
  const raw = cache.get(sid);

  if (!raw) return null;

  try {
    const session = JSON.parse(raw);

  if (!session?.email || !session?.role || !session?.status) {
    return null;
  }


    return session;

  } catch (err) {
    return null;
  }
}