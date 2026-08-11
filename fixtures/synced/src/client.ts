const title = import.meta.env.VITE_APP_TITLE;

export function banner(): string {
  return String(title ?? "app");
}
