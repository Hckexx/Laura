/** Lets the library stores tell the sync service about changes without importing it (it imports them). */
export const syncHooks: { changed: () => void; deleted: (kind: 'cw' | 'list', key: string) => void } = {
  changed: () => {},
  deleted: () => {},
}
