import { createServer } from "node:http";

const url = process.env.DATABASE_URL;
const key = process.env["API_KEY"];

export function boot() {
  if (!url || !key) throw new Error("missing env");
  return createServer((_req, res) => {
    res.end("ok");
  });
}
