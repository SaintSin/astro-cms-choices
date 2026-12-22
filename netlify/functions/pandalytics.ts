// netlify/functions/pandalytics.ts
// 2026-12-22T00:00:00Z

import type { Handler, HandlerEvent } from "@netlify/functions";

interface MetricData {
	session_id: string;
	site_id: string;
	url: string;
	path?: string;
	referrer?: string;
	country_code?: string;
	timezone?: string;
	screen_width?: number;
	screen_height?: number;
	user_agent?: string;
	browser?: string;
	visitor_id?: string;
	lcp?: number;
	cls?: number;
	fcp?: number;
	ttfb?: number;
	inp?: number;
	duration_ms?: number;
	utm_source?: string;
	utm_medium?: string;
	utm_campaign?: string;
	utm_term?: string;
	utm_content?: string;
}

const JSON_HEADERS = { "Content-Type": "application/json" };
// Generous for this payload shape (a handful of short fields plus a 2000-char
// URL/referrer cap below) — just a backstop against unbounded request bodies.
const MAX_BODY_LENGTH = 20_000;

/** Returns a length-capped string, or null for anything that isn't actually a string. */
function truncate(val: unknown, maxLen: number): string | null {
	if (typeof val !== "string" || !val) return null;
	return val.length > maxLen ? val.slice(0, maxLen) : val;
}

/** Returns a finite number, or null for anything else (NaN, Infinity, strings, objects...). */
function safeNumber(val: unknown): number | null {
	return typeof val === "number" && Number.isFinite(val) ? val : null;
}

/** Far above any real layout shift score; larger or negative values are junk. */
const MAX_PLAUSIBLE_CLS = 100;

/** Like safeNumber, but only within 0..max: the endpoint is public. */
function safeRange(val: unknown, max: number): number | null {
	const n = safeNumber(val);
	return n !== null && n >= 0 && n <= max ? n : null;
}

/**
 * Timing metrics (lcp/fcp/ttfb/inp, in ms) above this are almost certainly a
 * backgrounded/throttled-tab artifact rather than a real paint the user perceived
 * — Chrome heavily throttles rAF/timers in hidden tabs, which can delay a buffered
 * PerformanceObserver callback well past the actual paint. Seen: sessions reporting
 * LCP up to 646,964ms (10+ min) on a single generic UA, dominating page averages on
 * lower-traffic pages. 60s is generous enough to keep every real paint.
 */
const MAX_PLAUSIBLE_TIMING_MS = 60_000;

/** Like safeNumber, but also rejects implausibly large timing values (see above). */
function safeTiming(val: unknown): number | null {
	const n = safeNumber(val);
	return n !== null && n >= 0 && n <= MAX_PLAUSIBLE_TIMING_MS ? n : null;
}

function parseBrowser(userAgent: string | null | undefined): string {
	if (!userAgent) return "Unknown";
	const ua = userAgent.toLowerCase();

	if (ua.includes("firefox/")) {
		const version = userAgent.match(/firefox\/(\d+)/i);
		return `Firefox ${version ? version[1] : ""}`;
	} else if (ua.includes("edg/")) {
		const version = userAgent.match(/edg\/(\d+)/i);
		return `Edge ${version ? version[1] : ""}`;
	} else if (ua.includes("chrome/") && !ua.includes("edg")) {
		const version = userAgent.match(/chrome\/(\d+)/i);
		return `Chrome ${version ? version[1] : ""}`;
	} else if (ua.includes("safari/") && !ua.includes("chrome")) {
		const version = userAgent.match(/version\/(\d+)/i);
		return `Safari ${version ? version[1] : ""}`;
	}
	return "Other";
}

/**
 * Hosts this site records analytics for; the first is the canonical site id. The
 * endpoint is public and writes to a database shared by every Pandalytics site, so it
 * must not trust a client-supplied `site_id` (a copied snippet or a deploy-preview
 * hostname would otherwise file its traffic under whatever it claims). Override with
 * PANDALYTICS_ALLOWED_HOSTS (comma-separated); an empty list means unrestricted.
 * Reference copy and notes: pandalytics-2/docs/review-2026-10-24.md
 */
const DEFAULT_ALLOWED_HOSTS: string[] = ["astro-what-cms.netlify.app"];

function allowedHosts(): string[] {
	const fromEnv = (process.env.PANDALYTICS_ALLOWED_HOSTS ?? "")
		.split(",")
		.map((h) => h.trim().toLowerCase())
		.filter(Boolean);
	return fromEnv.length > 0 ? fromEnv : DEFAULT_ALLOWED_HOSTS;
}

type RequestHeaders = Record<string, string | undefined>;

function hostOf(value: string | undefined): string | null {
	if (!value) return null;
	const first = value.split(",")[0].trim().toLowerCase();
	try {
		return new URL(first.includes("://") ? first : `https://${first}`).hostname;
	} catch {
		return null;
	}
}

/**
 * True when the request came from an allowed host. The browser's Origin (else Referer)
 * is the most reliable signal, since the page itself is making the request; the Host
 * the function was reached on is the fallback when neither is sent.
 */
function isAllowedRequest(headers: RequestHeaders, allowed: string[]): boolean {
	if (allowed.length === 0) return true;
	const origin = hostOf(headers.origin ?? headers.referer);
	if (origin) return allowed.includes(origin);
	const host = hostOf(headers["x-forwarded-host"] ?? headers.host);
	return host !== null && allowed.includes(host);
}

/** The site id to store: the client's value if it is an allowed host, else the canonical host. */
function resolveSiteId(
	clientSiteId: unknown,
	allowed: string[],
): string | null {
	if (allowed.length === 0)
		return typeof clientSiteId === "string" && clientSiteId
			? clientSiteId
			: null;
	return typeof clientSiteId === "string" &&
		allowed.includes(clientSiteId.toLowerCase())
		? clientSiteId.toLowerCase()
		: allowed[0];
}

/** A page left open longer than this is treated as an unknown arrival time. */
const MAX_DWELL_MS = 24 * 60 * 60 * 1000;

/**
 * The client reports once, when the visitor LEAVES a page, so the time we receive the
 * beacon is the leave time. Timestamps mean "arrival" (the session triggers and the
 * dashboard date windows assume it), so subtract the reported dwell time.
 */
function arrivalTimestamp(receivedAt: number, durationMs: unknown): number {
	const d = safeNumber(durationMs);
	return d !== null && d > 0 && d <= MAX_DWELL_MS
		? receivedAt - Math.round(d)
		: receivedAt;
}

/**
 * Turso returns HTTP 200 even when a statement fails, with an `{ error }` entry in the
 * response array in place of `{ results }`. Checking only the HTTP status let failed
 * writes vanish silently.
 */
function statementErrors(body: unknown): string[] {
	if (!Array.isArray(body)) return [];
	return body
		.filter((r) => r && typeof r === "object" && "error" in r)
		.map((r) => String((r as { error: unknown }).error));
}

function parseBody(raw: string | null): MetricData | null {
	if (raw && raw.length > MAX_BODY_LENGTH) return null;
	try {
		return JSON.parse(raw || "{}") as MetricData;
	} catch {
		return null;
	}
}

function buildStatements(
	data: MetricData,
	countryCode: string | null,
	timestamp: number,
) {
	const browser = data.browser || parseBrowser(data.user_agent);

	const sessionSql = `
    INSERT INTO sessions (
      session_id, site_id, start_time, country_code, timezone,
      screen_width, screen_height, user_agent, browser, visitor_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(session_id) DO UPDATE SET
      start_time = MIN(start_time, EXCLUDED.start_time),
      country_code = COALESCE(country_code, EXCLUDED.country_code),
      timezone = COALESCE(timezone, EXCLUDED.timezone),
      screen_width = COALESCE(screen_width, EXCLUDED.screen_width),
      screen_height = COALESCE(screen_height, EXCLUDED.screen_height),
      user_agent = COALESCE(user_agent, EXCLUDED.user_agent),
      browser = COALESCE(browser, EXCLUDED.browser),
      visitor_id = COALESCE(visitor_id, EXCLUDED.visitor_id),
      updated_at = strftime('%s', 'now') * 1000
  `;

	const pageviewSql = `
    INSERT INTO pageviews (
      session_id, url, path, referrer, timestamp,
      lcp, cls, fcp, ttfb, inp, duration_ms,
      utm_source, utm_medium, utm_campaign, utm_term, utm_content
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

	return [
		{
			q: sessionSql,
			params: [
				truncate(data.session_id, 100),
				truncate(data.site_id, 200),
				timestamp,
				truncate(countryCode, 10),
				truncate(data.timezone, 50),
				safeNumber(data.screen_width),
				safeNumber(data.screen_height),
				truncate(data.user_agent, 500),
				truncate(browser, 50),
				truncate(data.visitor_id, 100),
			],
		},
		{
			q: pageviewSql,
			params: [
				truncate(data.session_id, 100),
				truncate(data.url, 2000),
				truncate(data.path, 500),
				truncate(data.referrer, 2000),
				timestamp,
				safeTiming(data.lcp),
				safeRange(data.cls, MAX_PLAUSIBLE_CLS),
				safeTiming(data.fcp),
				safeTiming(data.ttfb),
				safeTiming(data.inp),
				safeRange(data.duration_ms, MAX_DWELL_MS),
				truncate(data.utm_source, 200),
				truncate(data.utm_medium, 200),
				truncate(data.utm_campaign, 200),
				truncate(data.utm_term, 200),
				truncate(data.utm_content, 200),
			],
		},
	];
}

async function writeTurso(
	endpoint: string,
	token: string,
	statements: object[],
) {
	const response = await fetch(endpoint, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({ statements }),
	});

	if (!response.ok) {
		const text = await response.text();
		console.error("Database error:", response.status, text);
		return {
			statusCode: 500,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Database error" }),
		};
	}
	const errors = statementErrors(await response.json().catch(() => null));
	if (errors.length > 0) {
		console.error("Database statement error:", errors.join(" | "));
		return {
			statusCode: 500,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Database error" }),
		};
	}
	return null;
}

export const handler: Handler = async (event: HandlerEvent) => {
	if (event.httpMethod !== "POST") {
		return {
			statusCode: 405,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Method Not Allowed" }),
		};
	}

	const allowed = allowedHosts();
	if (!isAllowedRequest(event.headers, allowed)) {
		console.log("Ignored request for an unlisted host");
		return {
			statusCode: 202,
			headers: JSON_HEADERS,
			body: JSON.stringify({ ok: true, ignored: true }),
		};
	}

	const data = parseBody(event.body);
	if (!data) {
		return {
			statusCode: 400,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Invalid JSON" }),
		};
	}

	// Never trust the client's site id: pin it to an allowed host.
	const resolvedSite = resolveSiteId(data.site_id, allowed);
	if (resolvedSite) data.site_id = resolvedSite;

	const { session_id, site_id, url, path } = data;
	if (
		typeof session_id !== "string" ||
		!session_id ||
		typeof site_id !== "string" ||
		!site_id ||
		typeof url !== "string" ||
		!url
	) {
		return {
			statusCode: 400,
			headers: JSON_HEADERS,
			body: JSON.stringify({
				error: "Missing required fields: session_id, site_id, url",
			}),
		};
	}

	const endpoint = process.env.PANDALYTICS_TURSO_REST_ENDPOINT;
	const token = process.env.PANDALYTICS_TURSO_API_TOKEN;
	if (!endpoint || !token) {
		console.error("Missing required environment variables");
		return {
			statusCode: 500,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Server configuration error" }),
		};
	}

	// Country comes from the platform header only; a client-supplied value is ignored.
	const countryCode = event.headers["x-country"] ?? null;
	const statements = buildStatements(
		data,
		countryCode,
		arrivalTimestamp(Date.now(), data.duration_ms),
	);

	try {
		const dbError = await writeTurso(endpoint, token, statements);
		if (dbError) return dbError;
		console.log("Pageview recorded:", path || url);
		return {
			statusCode: 200,
			headers: JSON_HEADERS,
			body: JSON.stringify({ ok: true }),
		};
	} catch (err) {
		console.error("Fetch error:", err);
		return {
			statusCode: 500,
			headers: JSON_HEADERS,
			body: JSON.stringify({ error: "Internal server error" }),
		};
	}
};
