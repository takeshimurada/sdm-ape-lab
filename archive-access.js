export function isArchiveAdmin(authorization, password) {
  return Boolean(password) && authorization === `Bearer ${encodeURIComponent(password)}`;
}

export function selectArchive(items, admin) {
  if (!Array.isArray(items)) throw new Error('Invalid archive data');
  return admin ? items : items.filter(item => !item.hidden);
}

export function validArchive(items) {
  return Array.isArray(items) && items.every(item =>
    Number.isSafeInteger(item?.id) && typeof item.title === 'string' &&
    (item.hidden === undefined || typeof item.hidden === 'boolean')
  ) && new Set(items.map(item => item.id)).size === items.length;
}
