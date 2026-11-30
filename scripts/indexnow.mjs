/**
 * Tells IndexNow which pages of the live site are new or changed, so Bing (and
 * every other engine that shares IndexNow submissions: Yandex, Seznam, Naver,
 * Yep) recrawls them without anyone submitting URLs by hand.
 *
 *   npm run indexnow -- --previous last.json   pages that are new or changed since a snapshot
 *   npm run indexnow -- --since 2026-11-28     pages whose lastmod is on/after that
 *   npm run indexnow -- --all                  every page in the sitemap
 *   npm run indexnow -- --all --dry-run        print the payload, send nothing
 *   ... --save next.json                       also write this run's snapshot
 *
 * The URLs come from the LIVE sitemap, not from this checkout: it is what the
 * engines will crawl, and it carries the Notion articles, which only exist at
 * request time. Only URLs on HOST are ever sent; anything else in the sitemap
 * is reported and dropped.
 *
 * IndexNow asks for changed URLs only, never the same unchanged URL again. So
 * the workflow saves a snapshot (every URL and its lastmod) after each
 * successful run, and the next run sends `--previous` that snapshot: a URL goes
 * out only if it is new or its lastmod differs. That is exact whatever the
 * dates are. Comparing lastmod with the time of the last run is not: Notion
 * dates are midnight UTC and copy dates are set before the merge, so both are
 * usually OLDER than the last run, and the change would never be sent.
 *
 * The key is the name of the one `public/<32 hex>.txt` file, whose content is
 * the key itself — that file is how an engine checks a submission really comes
 * from the site's owner. To rotate it, replace the file; nothing else changes.
 * Before a real submission the script confirms the file is served on the live
 * site with exactly that content, retrying for a minute in case the deploy
 * that added it is still going live.
 *
 * Exit code: 0 when IndexNow answers 200 or 202 (or there was nothing to
 * submit), 1 on any failure, 2 on bad arguments. Run by
 * .github/workflows/indexnow.yml after each production deploy and once a day.
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

/** The production host. Keep in step with SITE_URL in src/lib/site.ts. */
const HOST = "lengocha.vercel.app";
const ORIGIN = `https://${HOST}`;
const SITEMAP_URL = `${ORIGIN}/sitemap.xml`;

/** The shared endpoint: one submission here reaches every IndexNow engine. */
const ENDPOINT = "https://api.indexnow.org/indexnow";

/** IndexNow's limit on URLs per request. */
const MAX_URLS_PER_REQUEST = 10_000;

const REQUEST_TIMEOUT_MS = 30_000;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const KEY_FILE = /^[0-9a-f]{32}\.txt$/;

/** What IndexNow's status codes mean, from https://www.indexnow.org/documentation. */
const STATUS_MEANING = {
  200: "URLs submitted",
  202: "URLs received; the key is still being validated",
  400: "bad request (invalid format)",
  403: "key not valid: key file not found, or its content does not match",
  422: "URLs do not belong to the host, or the key does not match the schema",
  429: "too many requests (seen as potential spam)",
};

const USAGE = `Usage: node scripts/indexnow.mjs (--previous <file> | --since <ISO date> | --all)
                                [--save <file>] [--dry-run]

  --previous <file> submit URLs that are new, or whose <lastmod> differs, compared
                    with a snapshot written by --save on an earlier run
  --since <date>    submit URLs whose <lastmod> is on or after <date>
                    (e.g. 2026-11-28 or 2026-11-28T09:00:00Z; a date alone is UTC midnight)
  --all             submit every URL in ${SITEMAP_URL}
  --save <file>     when the run succeeds (a dry run too), write the sitemap's URLs and
                    lastmods to <file>, for a later --previous
  --dry-run         print the payload and send nothing
  -h, --help        show this help`;

/** Bumped if the snapshot's shape ever changes, so an old one is refused, not misread. */
const SNAPSHOT_VERSION = 1;

class UsageError extends Error {}

function parseOptions(argv) {
  let values;
  try {
    ({ values } = parseArgs({
      args: argv,
      options: {
        previous: { type: "string" },
        since: { type: "string" },
        all: { type: "boolean", default: false },
        save: { type: "string" },
        "dry-run": { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch (error) {
    throw new UsageError(error.message);
  }
  if (values.help) return { help: true };
  const modes = [values.previous !== undefined, values.since !== undefined, values.all];
  if (modes.filter(Boolean).length !== 1) {
    throw new UsageError("pass exactly one of --previous <file>, --since <date> or --all");
  }

  let since;
  if (values.since !== undefined) {
    // Date.parse alone accepts things like "2" (as the year 2001), so insist on
    // an ISO date first.
    since = /^\d{4}-\d{2}-\d{2}(T.+)?$/.test(values.since) ? new Date(values.since) : undefined;
    if (!since || Number.isNaN(since.getTime())) {
      throw new UsageError(`--since wants an ISO date such as 2026-11-28, got "${values.since}"`);
    }
  }
  return {
    previous: values.previous,
    since,
    all: values.all,
    save: values.save,
    dryRun: values["dry-run"],
  };
}

/** The key, from the single public/<32 hex>.txt file, which must contain exactly its own name. */
async function readKey() {
  const files = (await readdir(PUBLIC_DIR)).filter((name) => KEY_FILE.test(name));
  if (files.length !== 1) {
    throw new Error(
      `expected exactly one IndexNow key file (public/<32 hex chars>.txt), found ${files.length}: ${files.join(", ") || "none"}`,
    );
  }
  const key = files[0].slice(0, -".txt".length);
  const content = await readFile(path.join(PUBLIC_DIR, files[0]), "utf8");
  if (content !== key) {
    throw new Error(`public/${files[0]} must contain its own name (${key}) and nothing else, not even a newline`);
  }
  return key;
}

async function fetchText(url, init = {}) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  return { status: response.status, statusText: response.statusText, body: await response.text() };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs `attempt` until it returns true, up to `tries` times, `delayMs` apart. */
async function retry(tries, delayMs, attempt) {
  for (let i = 1; i <= tries; i++) {
    if (await attempt(i)) return true;
    if (i < tries) await sleep(delayMs);
  }
  return false;
}

function decodeXml(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Each <url>'s <loc> and <lastmod> (undefined when absent or unparseable). */
function parseSitemap(xml) {
  if (/<sitemapindex[\s>]/.test(xml)) {
    throw new Error(`${SITEMAP_URL} is a sitemap index; this script only reads a plain <urlset>`);
  }
  const entries = [];
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>\s*([\s\S]*?)\s*<\/loc>/)?.[1];
    if (!loc) continue;
    const lastmodText = block.match(/<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/)?.[1];
    const lastmod = lastmodText ? new Date(lastmodText) : undefined;
    entries.push({
      url: decodeXml(loc),
      lastmod: lastmod && !Number.isNaN(lastmod.getTime()) ? lastmod : undefined,
    });
  }
  return entries;
}

function isOnHost(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.host === HOST;
  } catch {
    return false;
  }
}

async function loadSitemap() {
  let result;
  await retry(3, 5_000, async (i) => {
    try {
      result = await fetchText(SITEMAP_URL);
    } catch (error) {
      console.warn(`  sitemap attempt ${i}: ${error.message}`);
      return false;
    }
    if (result.status >= 500) console.warn(`  sitemap attempt ${i}: HTTP ${result.status}`);
    return result.status < 500;
  });
  if (!result || result.status !== 200) {
    throw new Error(`could not read ${SITEMAP_URL}: ${result ? `HTTP ${result.status}` : "no response"}`);
  }
  const entries = parseSitemap(result.body);
  if (entries.length === 0) throw new Error(`${SITEMAP_URL} lists no URLs`);
  return entries;
}

/**
 * Every URL in the sitemap that is on HOST, once, mapped to its lastmod as an
 * ISO string (null when it has none). This is also what --save writes.
 */
function pagesOnHost(entries) {
  const pages = new Map();
  for (const entry of entries) {
    if (!isOnHost(entry.url)) {
      console.warn(`  skipped, not on ${HOST}: ${entry.url}`);
    } else if (!pages.has(entry.url)) {
      pages.set(entry.url, entry.lastmod ? entry.lastmod.toISOString() : null);
    }
  }
  return pages;
}

/** A snapshot written by writeSnapshot: when it was taken, and its URL -> lastmod map. */
async function readSnapshot(file) {
  let data;
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    throw new Error(`could not read the snapshot ${file}: ${error.message}`);
  }
  const urls = data?.urls;
  const valid =
    data?.version === SNAPSHOT_VERSION &&
    typeof urls === "object" &&
    urls !== null &&
    !Array.isArray(urls) &&
    Object.values(urls).every((lastmod) => lastmod === null || typeof lastmod === "string");
  if (!valid) throw new Error(`${file} is not a version ${SNAPSHOT_VERSION} snapshot written by --save`);
  return { takenAt: String(data.takenAt), pages: new Map(Object.entries(urls)) };
}

/**
 * Writes `pages` as a snapshot. URLs of the previous snapshot that this sitemap
 * lacks are carried over with their old lastmod: when Notion fails, the sitemap
 * still answers 200, only without the articles, and without this the next
 * healthy run would resend every article as new.
 */
async function writeSnapshot(file, pages, previous) {
  const urls = Object.fromEntries(pages);
  for (const [url, lastmod] of previous?.pages ?? []) {
    if (!pages.has(url)) urls[url] = lastmod;
  }
  const snapshot = { version: SNAPSHOT_VERSION, sitemap: SITEMAP_URL, takenAt: new Date().toISOString(), urls };
  await writeFile(file, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`Saved a snapshot of ${Object.keys(urls).length} URL(s) to ${file}`);
}

function selectUrls(pages, { all, since, previous }) {
  if (all) return [...pages.keys()];

  if (since) {
    const undated = [...pages.values()].filter((lastmod) => lastmod === null).length;
    if (undated > 0) console.warn(`  ${undated} URL(s) have no <lastmod> and were left out`);
    return [...pages]
      .filter(([, lastmod]) => lastmod !== null && new Date(lastmod) >= since)
      .map(([url]) => url);
  }

  const chosen = [];
  for (const [url, lastmod] of pages) {
    if (!previous.pages.has(url)) {
      console.log(`  new: ${url}`);
      chosen.push(url);
    } else if (previous.pages.get(url) !== lastmod) {
      console.log(`  changed: ${url} (lastmod ${previous.pages.get(url)} -> ${lastmod})`);
      chosen.push(url);
    }
  }
  const gone = [...previous.pages.keys()].filter((url) => !pages.has(url)).length;
  if (gone > 0) {
    console.log(`  ${gone} URL(s) from the snapshot are not in the sitemap: not sent, kept in the next snapshot`);
  }
  return chosen;
}

/** True when the live key file answers 200 with exactly the key. */
async function keyFileIsLive(keyLocation, key, { tries, delayMs }) {
  return retry(tries, delayMs, async (i) => {
    let result;
    try {
      // Not following redirects: the file has to be at keyLocation itself.
      result = await fetchText(keyLocation, { redirect: "manual" });
    } catch (error) {
      console.warn(`  key file attempt ${i}: ${error.message}`);
      return false;
    }
    const ok = result.status === 200 && result.body === key;
    const detail = result.status === 200 && !ok ? ", but its content is not the key" : "";
    console.log(`  key file attempt ${i}: HTTP ${result.status}${detail}`);
    return ok;
  });
}

async function submit(payload) {
  const result = await fetchText(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  const meaning = STATUS_MEANING[result.status] ?? result.statusText;
  const body = result.body.trim() ? `\n  response: ${result.body.trim().slice(0, 500)}` : "";
  console.log(`IndexNow answered HTTP ${result.status} (${meaning}) for ${payload.urlList.length} URL(s)${body}`);
  return result.status === 200 || result.status === 202;
}

async function main(argv) {
  const options = parseOptions(argv);
  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  const key = await readKey();
  const keyLocation = `${ORIGIN}/${key}.txt`;
  // Read before the sitemap, so a bad snapshot fails fast.
  const previous = options.previous ? await readSnapshot(options.previous) : undefined;

  const entries = await loadSitemap();
  console.log(`Sitemap ${SITEMAP_URL}: ${entries.length} URL(s)`);
  const pages = pagesOnHost(entries);

  /** Writes the --save snapshot; called only on the way to exit code 0. */
  const save = async () => {
    if (options.save) await writeSnapshot(options.save, pages, previous);
  };

  const urls = selectUrls(pages, { ...options, previous });
  const scope = options.all
    ? "--all"
    : options.since
      ? `lastmod on/after ${options.since.toISOString()}`
      : `new or changed since the snapshot taken ${previous.takenAt}`;
  console.log(`Selected ${urls.length} URL(s) (${scope})`);
  if (urls.length === 0) {
    console.log("Nothing to submit.");
    await save();
    return 0;
  }

  const batches = [];
  for (let i = 0; i < urls.length; i += MAX_URLS_PER_REQUEST) {
    batches.push({ host: HOST, key, keyLocation, urlList: urls.slice(i, i + MAX_URLS_PER_REQUEST) });
  }

  if (options.dryRun) {
    console.log(`Checking ${keyLocation} (once, as a dry run does not wait for it)`);
    const live = await keyFileIsLive(keyLocation, key, { tries: 1, delayMs: 0 });
    if (!live) console.warn("  warning: the key file is not live yet; a real submission would stop here");
    for (const payload of batches) {
      console.log(`Dry run, not sent. POST ${ENDPOINT}\n${JSON.stringify(payload, null, 2)}`);
    }
    await save();
    return 0;
  }

  console.log(`Checking ${keyLocation}`);
  if (!(await keyFileIsLive(keyLocation, key, { tries: 6, delayMs: 10_000 }))) {
    console.error(`The key file is not served at ${keyLocation} with the key as its content; not submitting.`);
    return 1;
  }

  let ok = true;
  for (const payload of batches) {
    console.log(`POST ${ENDPOINT} with ${payload.urlList.length} URL(s)`);
    ok = (await submit(payload)) && ok;
  }
  if (!ok) return 1;
  await save();
  return 0;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  if (error instanceof UsageError) {
    console.error(`${error.message}\n\n${USAGE}`);
    process.exitCode = 2;
  } else {
    console.error(`indexnow: ${error.message}`);
    process.exitCode = 1;
  }
}
