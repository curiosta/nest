#!/usr/bin/env node
/**
 * Read-only weekly freshness check for nest.curiosta.com.
 * Checks upcoming dated fairs, recurring hub spans, and external source URLs.
 * Never commits, pushes, or modifies repository files.
 */
import fs from "node:fs";

const calHtml = fs.readFileSync("calendar/index.html", "utf8");
const m = calHtml.match(/<script[^>]*id="caldata"[^>]*>([\s\S]*?)<\/script>/i);
if (!m) { console.error("ERROR: #caldata not found in calendar/index.html"); process.exit(1); }
const data = JSON.parse(m[1]);
const today = new Date().toISOString().slice(0, 10);
const ym = today.slice(0, 7);
const upcoming = data.fairs.filter(f => f.end && f.end >= today);
const expiredSpans = data.fairs.filter(f => Array.isArray(f.span) && f.span[1] && f.span[1] < ym);

const lines = [
  "# NEST weekly freshness check (" + today + ")", "",
  "- Total entries in calendar: **" + data.fairs.length + "**",
  "- Last recorded refresh: **" + (data.checked || "unknown") + "**",
  "- Upcoming dated fairs (>= " + today + "): **" + upcoming.length + "**",
  "- Recurring spans ending before " + ym + ": **" + expiredSpans.length + "**", "",
];
if (upcoming.length === 0) lines.push("## Warning: no upcoming dated fairs", "", "Refresh the calendar from verified official sources.", "");
if (expiredSpans.length > 0) {
  lines.push("## Warning: expired recurring spans", "");
  for (const f of expiredSpans) lines.push("- " + f.name + " (span ended " + f.span[1] + ")");
  lines.push("");
}

async function probe(url, method) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(url, { method, redirect: "follow", signal: ctl.signal });
    if (r.body && r.body.cancel) r.body.cancel().catch(() => {});
    return r.status;
  } finally { clearTimeout(t); }
}

const urls = [...new Set([...upcoming.map(f => f.url), ...data.hubs.map(i => data.fairs[i] && data.fairs[i].url)].filter(Boolean))];
const dead = [], warned = [];
for (const url of urls) {
  try {
    let status = await probe(url, "HEAD");
    if (status === 403 || status === 404 || status === 405) status = await probe(url, "GET");
    if (status === 404 || status === 410) dead.push(status + " " + url);
    else if (status >= 400) warned.push(status + " " + url);
  } catch (err) { warned.push("timeout/net " + url); }
}

lines.push("## Link check (" + urls.length + " upcoming and hub URLs)", "");
lines.push("- Dead (404/410): **" + dead.length + "**");
lines.push("- Blocked or timed out (manual check): **" + warned.length + "**");
if (dead.length) { lines.push("", "### Dead links"); for (const d of dead) lines.push("- " + d); }
if (warned.length) { lines.push("", "### Blocked or timed out"); for (const w of warned) lines.push("- " + w); }
const report = lines.join("\n") + "\n";
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
if (dead.length > 0) process.exitCode = 1;
