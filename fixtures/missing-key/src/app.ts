export function connect() {
  const url = process.env.DATABASE_URL;
  const key = process.env.API_KEY;
  const port = process.env.PORT ?? "3000";
  return { url, key, port };
}
