// OAuth `state`: a one-time random value that ties GitHub's callback to the
// browser that started the sign-in (protects the callback from forged requests).
//
// It lives in a short-lived HttpOnly cookie, not in server memory, because on
// Vercel the start and the callback may be handled by different server instances.
// Another site can make a browser visit our callback, but cannot set this cookie.
import crypto from "node:crypto";
import { parseRepoPath } from "../../integrations/github.js";
import { parseCookies, cookieAttributes } from "./session.cookie.js";

const STATE_COOKIE = "gr_oauth";
const STATE_TTL_S = 10 * 60; // a sign-in must finish within 10 minutes

function stateCookie(value, maxAge) {
  return `${STATE_COOKIE}=${value}; HttpOnly; Path=/api/auth; Max-Age=${maxAge}${cookieAttributes()}`;
}

/**
 * Starts a sign-in: sets the state cookie.
 * @param {string|null} repo repository to return to after sign-in, if any
 * @returns {string} the random state value to send to GitHub
 */
export function startOAuth(res, repo) {
  const state = crypto.randomBytes(24).toString("hex");
  res.append("Set-Cookie", stateCookie(encodeURIComponent(`${state}:${repo ?? ""}`), STATE_TTL_S));
  return state;
}

/**
 * Checks the state GitHub sent back against this browser's cookie, then clears the cookie.
 * @returns {{ repo: string|null } | null} null when they do not match (or the cookie expired)
 */
export function finishOAuth(req, res) {
  const [state, repo] = (parseCookies(req.headers.cookie)[STATE_COOKIE] || "").split(":");
  if (!state || state !== req.query.state) return null;
  res.append("Set-Cookie", stateCookie("", 0));
  return { repo: parseRepoPath(repo)?.fullName ?? null };
}
