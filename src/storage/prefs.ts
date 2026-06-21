const PREFS_KEY = 'fp_editor_prefs';

export interface EditorPrefs {
  snapPrecision: number;
  gridVisible: boolean;
  snapEnabled: boolean;
  defaultWallThickness: number;
  recentSchemeId: string | null;
  leftPanelCollapsed: boolean;
  rightPanelCollapsed: boolean;
}

const DEFAULT_PREFS: EditorPrefs = {
  snapPrecision: 10,
  gridVisible: true,
  snapEnabled: true,
  defaultWallThickness: 24,
  recentSchemeId: null,
  leftPanelCollapsed: false,
  rightPanelCollapsed: false,
};

export function loadPrefs(): EditorPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      snapPrecision:
        typeof parsed.snapPrecision === 'number' && !isNaN(parsed.snapPrecision)
          ? parsed.snapPrecision
          : DEFAULT_PREFS.snapPrecision,
      gridVisible:
        typeof parsed.gridVisible === 'boolean' ? parsed.gridVisible : DEFAULT_PREFS.gridVisible,
      snapEnabled:
        typeof parsed.snapEnabled === 'boolean' ? parsed.snapEnabled : DEFAULT_PREFS.snapEnabled,
      defaultWallThickness:
        typeof parsed.defaultWallThickness === 'number' && !isNaN(parsed.defaultWallThickness)
          ? parsed.defaultWallThickness
          : DEFAULT_PREFS.defaultWallThickness,
      recentSchemeId:
        typeof parsed.recentSchemeId === 'string' ? parsed.recentSchemeId : DEFAULT_PREFS.recentSchemeId,
      leftPanelCollapsed:
        typeof parsed.leftPanelCollapsed === 'boolean'
          ? parsed.leftPanelCollapsed
          : DEFAULT_PREFS.leftPanelCollapsed,
      rightPanelCollapsed:
        typeof parsed.rightPanelCollapsed === 'boolean'
          ? parsed.rightPanelCollapsed
          : DEFAULT_PREFS.rightPanelCollapsed,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(p: EditorPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
  }
}

export function patchPrefs(p: Partial<EditorPrefs>): void {
  const current = loadPrefs();
  savePrefs({ ...current, ...p });
}
