// Vercel entry point: runs the Express backend (server/) as one serverless function.
// vercel.json sends every /api/* request here. Locally this file is not used;
// server/src/server.js starts the same app instead.
import { createApp } from "../server/src/app.js";
import { connectMongo, redactMongoError } from "../server/src/config/database.js";
import { missingRequiredEnv } from "../server/src/config/env.js";

const app = createApp();
let connecting; // kept between requests, so a warm function connects to MongoDB only once

export default async function handler(req, res) {
  try {
    const missing = missingRequiredEnv();
    if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
    connecting ??= connectMongo();
    const connection = await connecting;
    // An idle function is frozen, and its connection can go stale. A ping makes the driver reconnect.
    if (connection.readyState !== 1) await connection.db.command({ ping: 1 });
  } catch (err) {
    connecting = undefined; // try again on the next request
    console.error("Backend could not start:", redactMongoError(err));
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ status: "error", message: "The server is not ready. Try again." }));
  }
  return app(req, res);
}
