/**
 * Dark mode lives on the `html` element's class. The saved preference is `darkMode` on the
 * profile (`GET /me`), so nothing is kept in the browser. Until the profile loads, follow the
 * operating system.
 */
export function setDarkMode(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark);
}

export function systemPrefersDark(): boolean {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}
