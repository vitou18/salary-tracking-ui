/** The page names a settings route can carry in its `handle` (SettingsLayout draws them). */
export type SettingsTitle =
  | 'pages.settingsProfile'
  | 'pages.settingsIncome'
  | 'pages.settingsCategories'
  | 'pages.settingsAlerts'
  | 'pages.settingsPassword'
  | 'pages.settingsDevices';

export const settingsHandle = (title: SettingsTitle) => ({ title });
