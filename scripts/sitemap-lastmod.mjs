import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

const ARCHIVE_PAGE = "src/pages/archive/[...slug].astro";

// The files that hold each page's content: its template and the content or
// data it reads. Shared layouts and components are left out, so a footer
// edit does not re-date every page. A URL with no entry gets no <lastmod>.
export const sitemapSources = {
	"/": [
		"src/pages/index.astro",
		"src/components/EventPanel.astro",
		"src/components/homepage",
		"src/data/homepage.ts",
		"src/content/config",
		"src/content/events",
		"src/content/roster",
	],
	"/story/": ["src/pages/story/index.astro", "src/content/blog"],
	"/archive/": ["src/pages/archive/index.astro", "src/content/archive"],
	"/archive/event-ledger/": [
		ARCHIVE_PAGE,
		"src/content/archive/event-ledger.md",
	],
	"/archive/overview/": [ARCHIVE_PAGE, "src/content/archive/overview.md"],
	"/archive/people-network/": [
		ARCHIVE_PAGE,
		"src/content/archive/people-network.md",
	],
	"/archive/timeline/": [
		"src/pages/archive/timeline.astro",
		"src/content/archive/timeline.md",
	],
	"/archive/map/": ["src/pages/archive/map.astro", "src/content/events"],
	// generate-data.mjs builds these two pages' lists from the image files:
	// dated files in public/ and public/drive/, and public/radio/.
	"/archive/flyers/": [
		"src/pages/archive/flyers.astro",
		"scripts/generate-data.mjs",
		"public/drive",
		":(glob)public/*-20[0-9][0-9]-*",
	],
	"/archive/radio-shows/": [
		"src/pages/archive/radio-shows.astro",
		"scripts/generate-data.mjs",
		"public/radio",
	],
};

const git = (args) =>
	execFileSync("git", args, {
		cwd: root,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "ignore"],
		timeout: 120_000,
	}).trim();

// A shallow clone knows only its newest commit, which would date every page
// today. Fetch the rest of the history; if that fails, the sitemap goes out
// without <lastmod> rather than with a wrong one.
let fullHistory;
const hasFullHistory = () => {
	if (fullHistory === undefined) {
		try {
			if (git(["rev-parse", "--is-shallow-repository"]) === "true") {
				git(["fetch", "--unshallow", "--quiet"]);
			}
			fullHistory = git(["rev-parse", "--is-shallow-repository"]) === "false";
		} catch {
			fullHistory = false;
		}
	}
	return fullHistory;
};

// The date of the last commit to a page's sources, as an ISO string, or
// undefined when the page has no entry or the history is unavailable.
export const sitemapLastmod = (pathname) => {
	const sources = sitemapSources[pathname];
	if (!sources || !hasFullHistory()) return undefined;
	try {
		const date = git([
			"log",
			"-1",
			"--format=%cI",
			"--",
			...sources.map((source) =>
				source.startsWith(":(") ? source : `:(literal)${source}`,
			),
		]);
		return date ? new Date(date).toISOString() : undefined;
	} catch {
		return undefined;
	}
};
