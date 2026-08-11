const db = process.env.DATABASE_URL;

export function getDb() {
  return db;
}
