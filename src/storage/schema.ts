export const DB_NAME = 'floorplan_editor';
export const VERSION = 1;

export const STORES = {
  schemes: 'schemes',
  thumbnails: 'thumbnails',
  autosave: 'autosave',
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];
