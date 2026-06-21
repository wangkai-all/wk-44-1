export { DB_NAME, VERSION, STORES } from './schema';
export type { StoreName } from './schema';
export {
  saveScheme,
  loadScheme,
  loadAllSchemes,
  deleteScheme,
  saveAutosave,
  loadAutosave,
} from './schemeDB';
export { loadPrefs, savePrefs, patchPrefs } from './prefs';
export type { EditorPrefs } from './prefs';
