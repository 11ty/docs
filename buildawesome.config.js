import fs from "node:fs";
import { fileURLToPath } from "node:url";
import memoize from "memoize";
import { DateTime } from "luxon";
import HumanReadable from "human-readable-numbers";
import commaNumber from "comma-number";
import lodashGet from "lodash/get.js";
import shortHash from "short-hash";
import { ImportTransformer } from "esm-import-transformer";
import { transform as tweetbackTransform } from "@tweetback/canonical";
import { escapeAttribute, decodeHTML } from "entities";

import navigationPlugin from "@11ty/eleventy-navigation";
import eleventyImage from "@11ty/eleventy-img";
import eleventyWebcPlugin from "@11ty/eleventy-plugin-webc";
import {
	RenderPlugin,
	InputPathToUrlTransformPlugin /*, PreserveClosingTagsPlugin*/,
} from "@11ty/eleventy";
import fontAwesomePlugin from "@11ty/font-awesome";
import { getImageColors } from "@11ty/image-color";
import { parse as parseDateString } from "@11ty/parse-date-strings";

import imagePlugin from "./config/imagePlugin.js";
import {
	addedIn,
	coerceVersion,
	greaterThan,
	rcompare as compareVersion,
} from "./config/addedin.js";
import minificationLocalPlugin, { minifyJavaScriptFile } from "./config/minification.js";
import { bundleModulePath } from "./config/bundleJavaScript.js";
import cleanName from "./config/cleanAuthorName.js";
import objectHas from "./config/object-has.js";
import markdownPlugin from "./config/markdownPlugin.js";
import pageTocPlugin from "./config/pageTocPlugin.js";
import feedPlugin from "./config/feedPlugin.js";
import sidebarPlugin from "./config/sidebarPlugin.js";
import syntaxHighlightPlugin from "./config/syntaxHighlightPlugin.js";
import tabsPlugin, { codeTitleHtml } from "./config/tabsPlugin.js";

// Load .env if present (absent in production).
try {
	process.loadEnvFile();
} catch (e) {
	if (e.code !== "ENOENT") {
		throw e;
	}
}

// Hosts without a usable Open Graph image, use the screenshot service instead.
const screenshotOnlyHosts = new Set([
	"berryhouse.ca",
	"blog.fontawesome.com",
	"blog.glitch.com",
	"blog.mozilla.org",
	"chobble.com",
	"developer.chrome.com",
	"docs.flutter.dev",
	"hoeser.dev",
	"tc39.es",
	"v8.dev",
]);

function useScreenshotImage(url) {
	try {
		return screenshotOnlyHosts.has(new URL(url).hostname.replace(/^www\./, ""));
	} catch (e) {
		return false;
	}
}

function resolveModule(target) {
	return fileURLToPath(import.meta.resolve(target));
}

function displayUrl(url) {
	url = url.replace("https://", "");
	url = url.replace("http://", "");

	if (url.endsWith("/index.html")) {
		url = url.replace("/index.html", "/");
	}

	// remove trailing slash
	if (url.endsWith("/")) {
		url = url.slice(0, -1);
	}

	if (url.startsWith("www.")) {
		url = url.slice("www.".length);
	}

	return url;
}

let defaultAvatarHtml = `<img src="/img/default-avatar.png" alt="Default Avatar" loading="lazy" decoding="async" class="avatar" width="200" height="200">`;
const shortcodes = {
	communityAvatar(slug, alt = "") {
		if (!slug) {
			return defaultAvatarHtml;
		}
		if ((slug || "").startsWith("twitter:")) {
			return "";
		}
		return shortcodes.getGitHubAvatarHtml(slug, alt);
	},
	link(linkUrl, content) {
		return (linkUrl ? `<a href="${linkUrl}">` : "") + content + (linkUrl ? `</a>` : "");
	},
	async getScreenshotHtml(alt, siteUrl, sizes, preset = "small") {
		let zoom;
		let viewport = {
			width: 375,
			height: 375,
		};

		if (preset === "medium") {
			viewport.width = 464;
			viewport.height = 464;
			zoom = "smaller";
		} else if (preset === "opengraph") {
			viewport.width = 1200;
			viewport.height = 630;
			zoom = "bigger";
		}

		// wait a little longer for small images
		let advanced = "";
		if (preset === "small") {
			advanced = "_wait:2";
		}

		let isOpenGraphUrl =
			(preset === "opengraph" && !useScreenshotImage(siteUrl)) ||
			siteUrl.includes("www.youtube.com");
		let isSquare = viewport.width === viewport.height;
		let screenshotUrl;
		if (siteUrl) {
			if (isOpenGraphUrl) {
				screenshotUrl = `https://v1.opengraph.11ty.dev/${encodeURIComponent(siteUrl)}/small/jpeg/`;

				viewport.width = 1200;
				viewport.height = 630;
			} else {
				screenshotUrl = `https://screenshot.11ty.app/${encodeURIComponent(
					siteUrl,
				)}/${preset}/1:1/${zoom ? `${zoom}/` : ""}${advanced ? `${advanced}/` : ""}`;
			}
		}

		let options = {
			formats: ["jpeg"], // this format is irrelevant
			widths: ["auto"], // 260-440 in layout
			urlFormat: function () {
				return screenshotUrl;
			},
		};

		let stats = await eleventyImage(screenshotUrl, {
			...options,
			statsOnly: true,
			imageMetadataOverride: { width: viewport.width, height: viewport.height },
		});

		let attrs = {
			alt: alt ?? "",
			loading: "lazy",
			decoding: "async",
			sizes: sizes || "(min-width: 22em) 30vw, 100vw",
			class:
				"sites-screenshot" +
				(isOpenGraphUrl || preset === "opengraph"
					? ` sites-screenshot-og${isSquare ? " sites-screenshot-og-sq" : ""}`
					: ""),
			"eleventy:ignore": "",
		};

		return eleventyImage.generateHTML(stats, attrs);
	},
	getGeneratorImageHtml(url) {
		let d = new Date();
		// Daily
		let cacheBuster = `_${d.getFullYear()}_${d.getMonth()}_${d.getDate()}`;
		return `<img src="https://v1.generator.11ty.dev/image/${encodeURIComponent(
			url,
		)}/${cacheBuster}/" width="66" height="66" alt="" class="avatar avatar-large" loading="lazy" decoding="async" eleventy:ignore>`;
	},
	getHostingImageHtml(url) {
		return `<img src="https://v1.builtwith.11ty.dev/${encodeURIComponent(
			url,
		)}/image/host/" width="66" height="66" alt="" class="avatar avatar-large" loading="lazy" decoding="async" eleventy:ignore>`;
	},
	getAvatarHtmlFromFullUrl(fullUrl, cls = "", attrs = "", dims = [150, 150]) {
		if (cls === "avatar-tall") {
			dims = [120, 150];
		}

		// empty `alt=""` intentional
		return `<img src="${fullUrl}" width="${dims[0]}" height="${
			dims[1]
		}" alt="" class="avatar avatar-indieweb${
			cls ? ` ${cls}` : ""
		}" loading="lazy" decoding="async"${attrs ? ` ${attrs}` : ""}>`;
	},
	// WebC migration: indieweb-avatar.webc
	// size = "large"
	getIndieAvatarHtml(iconUrl, cls = "") {
		if (typeof iconUrl !== "string" || iconUrl.startsWith("/")) {
			return "";
		}
		let fullUrl = `https://v1.indieweb-avatar.11ty.dev/${encodeURIComponent(iconUrl)}/`;
		return shortcodes.getAvatarHtmlFromFullUrl(fullUrl, cls, "eleventy:ignore", [60, 60]);
	},
	getGitHubAvatarHtml(username, alt = "") {
		if (!username) {
			return "";
		}
		if (!alt) {
			alt = `GitHub Avatar for ${username}`;
		}

		let url = `https://avatars.githubusercontent.com/${username}?s=66`;
		return `<img src="${url}" width="66" height="66" alt="${alt}" class="avatar avatar-large" loading="lazy" decoding="async">`;
	},
	getOpenCollectiveAvatarHtml(supporter) {
		let preferIndiewebAvatarSlugs = ["nejlepsiceskacasina-com", "slovenskeonlinecasino-com"];
		let { image: url, name: username, hasDefaultAvatar, website } = supporter;
		let alt = `Open Collective Avatar for ${username}`;
		if (website && (hasDefaultAvatar || preferIndiewebAvatarSlugs.includes(supporter.slug))) {
			return shortcodes.getIndieAvatarHtml(website);
		}
		return `<img src="${url}" width="66" height="66" alt="${alt}" class="avatar avatar-large" loading="lazy" decoding="async" eleventy:optional="placeholder">`;
	},
};

function findBy(data, path, value) {
	return data.filter((entry) => {
		if (!path || !value) {
			return false;
		}

		let gotten = lodashGet(entry, path);
		if (!gotten) {
			return false;
		}

		if (Array.isArray(gotten)) {
			if (typeof value === "string") {
				return gotten.some(
					(item) =>
						typeof item === "string" &&
						item.localeCompare(value, undefined, { sensitivity: "base" }) === 0,
				);
			}
			return gotten.includes(value);
		}

		if (typeof value === "string") {
			return gotten.localeCompare(value, undefined, { sensitivity: "base" }) === 0;
		}

		return value === gotten;
	});
}

export default async function ($config) {
	if (process?.env?.CONCURRENCY) {
		$config.setConcurrency(Number(process.env.CONCURRENCY));
	}

	if (process?.env?.FREEZE_GLOBAL_DATA) {
		$config.setFreezeGlobalData(process.env.FREEZE_GLOBAL_DATA !== "false");
	}

	$config.setServerPassthroughCopyBehavior("passthrough");
	$config.addWatchTarget("src/_data/firehose.json");

	$config.ignores.add(".github/**");
	$config.ignores.add("_cache/**");
	$config.ignores.add("README.md");
	$config.ignores.add("src/docs/images.webc");
	// Un-ignores the gitignored firehose.json for --watch
	$config.ignores.add("!src/_data/firehose.json");

	if (process.env.NODE_ENV !== "production") {
		// Skip on local dev
		$config.ignores.add("src/authors/author-pages.md");

		let { date } = JSON.parse(fs.readFileSync("config/pageAuthorsImported.json", "utf8"));
		let days = Math.floor((Date.now() - Date.parse(date)) / (1000 * 60 * 60 * 24));
		if (days >= 14) {
			console.warn(
				`[11ty/website] Page contributors were last imported ${days} days ago. Run \`GITHUB_TOKEN=$(gh auth token) npm run get-page-authors\` to refresh them (token optional, but recommended for speed).`,
			);
		}
	}

	$config.setServerOptions({
		showVersion: false,
		domDiff: true,
	});

	/* Plugins */
	$config.addPlugin(syntaxHighlightPlugin);
	$config.addPlugin(tabsPlugin);

	$config.addPlugin(fontAwesomePlugin, {
		defaultAttributes: {
			class: "fa11ty-icon",
		},
	});

	$config.addPlugin(imagePlugin);
	$config.addPlugin(markdownPlugin);
	$config.addPlugin(pageTocPlugin);

	$config.addPlugin(minificationLocalPlugin);
	$config.addPlugin(RenderPlugin);

	$config.htmlTransformer.posthtmlProcessOptions.closingSingleTag = "slash";
	// $config.addPlugin(PreserveClosingTagsPlugin, {
	// 	tags: ["meta"]
	// });

	$config.addPlugin(InputPathToUrlTransformPlugin);

	$config.addPlugin(eleventyWebcPlugin, {
		components: [
			"./src/_includes/components/*.webc",
			// "npm:@11ty/is-land/*.webc",
			// "npm:@11ty/eleventy-plugin-syntaxhighlight/*.webc",
			"npm:@11ty/eleventy-img/*.webc",
		],
		bundlePluginOptions: {
			toFileDirectory: "dist",
		},
	});

	// Feeds (only in production)
	if (process.env.NODE_ENV === "production") {
		feedPlugin($config);
	}

	/* End plugins */

	$config.addPlugin(navigationPlugin);
	$config.addPlugin(sidebarPlugin);

	$config.addShortcode("getColorsForUrl", async (url) => {
		if (process.env.BUILDAWESOME_RUN_MODE !== "build") {
			return [];
		}

		let avatarUrl = `https://v1.indieweb-avatar.11ty.dev/${encodeURIComponent(url)}/`;

		return getImageColors(avatarUrl).then(
			(colors) => {
				return colors
					.map((c) => c.colorjs)
					.sort((a, b) => {
						return b.oklch.l + b.oklch.c - (a.oklch.l + a.oklch.c);
					});
			},
			(error) => {
				console.warn(`Error fetching colors from avatar for ${url}`, error);
				return []; // error, return empty set.
			},
		);
	});

	$config.addFilter("modulo", function (num, div) {
		return num % div;
	});

	// Attribute-safe text. Entities are decoded first so an already-encoded value
	// (say, an eleventyNavigation.title run through striptags) can’t double-escape.
	$config.addFilter("escapeAttribute", function (content) {
		return escapeAttribute(decodeHTML(String(content ?? "")));
	});

	$config.addFilter("throwErrorWhenMissing", function (arg, msg) {
		if (arg) {
			return;
		}
		throw new Error(msg + ` (via throwErrorWhenMissing filter on ${this.page.url})`);
	});
	$config.addFilter("coerceVersion", coerceVersion);
	$config.addNunjucksGlobal("semverGreaterThan", greaterThan);
	$config.addShortcode("addedin", addedIn);

	$config.addShortcode("generatoravatar", shortcodes.getGeneratorImageHtml);
	$config.addShortcode("hostavatar", shortcodes.getHostingImageHtml);
	$config.addShortcode("indieavatar", shortcodes.getIndieAvatarHtml);

	$config.addShortcode("indieweblink", function (content, url, iconUrl) {
		if (!url) {
			return content;
		}

		let imgHtml = shortcodes.getIndieAvatarHtml(iconUrl || url);
		return `<a href="${url}">${imgHtml}${content}</a>`;
	});

	$config.addShortcode("emoji", function (emoji, alt = "") {
		return (
			`<span aria-hidden="true" class="emoji">${emoji}</span>` +
			(alt ? `<span class="sr-only">${alt}</span>` : "")
		);
	});

	$config.addFilter("canonicalTwitterUrl", (url) => {
		try {
			return tweetbackTransform(url);
		} catch (e) {
			return url;
		}
	});

	$config.addFilter(
		"esmToCjs",
		memoize((sourceCode) => {
			try {
				let it = new ImportTransformer(sourceCode);
				let outputCode = it.transformToRequire();

				// lol
				return outputCode.replace("export default ", "module.exports = ");
			} catch (e) {
				console.log(sourceCode);
				throw e;
			}
		}),
	);

	$config.addShortcode("communityavatar", shortcodes.communityAvatar);

	// Avatar downloaded by the git import, falling back to the GitHub CDN
	$config.addShortcode("authoravatar", function (author) {
		if (!author?.avatarUrl) {
			return shortcodes.communityAvatar(author?.name);
		}

		return `<img src="${author.avatarUrl}" width="66" height="66" alt="GitHub Avatar for ${author.name}" class="avatar avatar-large" loading="lazy" decoding="async">`;
	});
	$config.addShortcode("opencollectiveavatar", shortcodes.getOpenCollectiveAvatarHtml);
	$config.addShortcode("getScreenshotHtml", shortcodes.getScreenshotHtml);

	$config.addShortcode("codetitle", codeTitleHtml);

	$config.addPairedShortcode("minilink", function (text, href) {
		return `<a href="${href}" class="minilink minilink-lower">${text}</a>`;
	});

	// WebC migration: TODO remove this after full conversion
	$config.addPassthroughCopy({
		"src/js/*.js": "js/",
		"src/css/type/*": "css/fonts/", // cera round pro
		"src/api/advent/*.{png,svg,jpg}": "api/advent/",
		"src/_includes/components/throbber.js": "js/throbber.js",
		"src/_includes/components/throbber.css": "css/throbber.css",
		"src/_includes/components/possum-mascot.js": "js/possum-mascot.js",
		"src/opensearch.xml": "opensearch.xml",
	});

	$config.addPassthroughCopy({
		[resolveModule("@11ty/logo/assets/logo-bg.svg")]: "img/logo-github.svg",
		// [resolveModule("@11ty/logo/assets/open-graph.jpg")]: "img/open-graph.jpg",
		[resolveModule("@11ty/logo/img/logo-784x1093.png")]: "img/logo.png",
		[resolveModule("@11ty/logo/img/logo-200x200.png")]: "img/logo-github.png",

		[resolveModule("speedlify2-score")]: "js/speedlify2-score.js",
		[resolveModule("@zachleat/seven-minute-tabs")]: "js/seven-minute-tabs.js",
		[resolveModule("@zachleat/filter-container")]: "js/filter-container.js",
		[resolveModule("@zachleat/table-of-contents")]: "js/table-of-contents.js",
		[resolveModule("lite-youtube-embed")]: `js/lite-yt-embed.js`,
		[resolveModule("@11ty/advent-calendar/advent-door.js")]: "js/advent-door.js",
		[resolveModule("@11ty/advent-calendar/advent-container.js")]: "js/advent-container.js",
		[resolveModule("@11ty/advent-calendar/advent-container.css")]: "css/advent-container.css",
		"node_modules/artificial-chart/artificial-chart.{css,js}": `static/`,

		// Eleventy Editor
		[resolveModule("@zachleat/line-numbers")]: "js/line-numbers.js",
		[resolveModule("@zachleat/browser-window")]: "js/browser-window.js",
	});

	// Eleventy Editor
	// Minification only happens in production
	await minifyJavaScriptFile(resolveModule("@11ty/client"), "dist/js/eleventy.core.browser.js");
	await minifyJavaScriptFile(
		resolveModule("@11ty/client/md"),
		"dist/js/eleventy.engine-md.browser.js",
	);
	await minifyJavaScriptFile(
		resolveModule("@11ty/client/liquid"),
		"dist/js/eleventy.engine-liquid.browser.js",
	);
	await bundleModulePath(
		"@awesome.me/webawesome/dist/components/copy-button/copy-button.js",
		"dist/js/wa-copy-button.js",
	);

	$config.addPassthroughCopy({
		"dist/": "/",
	});

	$config.addPassthroughCopy("src/img");
	$config.addPassthroughCopy("src/favicon.ico");
	$config.addPassthroughCopy("src/favicon.svg");
	$config.addPassthroughCopy({
		"./node_modules/@awesome.me/webawesome/dist-cdn/": "/static/web-awesome/",
	});

	$config.addFilter("matchbannerlink", (links, text) => {
		return links.find((entry) => entry.label.indexOf(text) !== -1);
	});

	$config.addFilter("lighthouseGoodDataCheck", function (data) {
		return !!data && !("error" in data);
	});

	$config.addFilter("lighthousePerfectScore", function (data) {
		return !!data && !("error" in data) && data.lighthouse.total === 400;
	});

	$config.addFilter("cardScreenshotHtml", async function (site) {
		let url = site.demo || site.url;
		if (!url) {
			return `<div class="sites-screenshot-container"><img alt="" class="sites-screenshot"></div>`;
		}
		if (site.screenshotOverride) {
			return `<div class="sites-screenshot-container"><img alt="${site.screenshotOverride.alt || ""}" loading="lazy" decoding="async" class="sites-screenshot" src="${site.screenshotOverride.src}" width="${site.screenshotOverride.width}" height="${site.screenshotOverride.height}"></div>`;
		}
		return `<div class="sites-screenshot-container">${await shortcodes.getScreenshotHtml("", url, null, site.screenshotSize)}</div>`;
	});

	$config.addFilter("speedlifyHash", function (site) {
		if (!site || !site.url) {
			// console.log( "speedlifyHash: Missing url for", site.name );
			return;
		}
		// note that this will fail _sometimes_ because these are requestedUrl and not final URLs (speedlify uses final URLs for hashing)
		return shortHash(site.url);
	});

	$config.addFilter("toJSON", function (obj) {
		return JSON.stringify(obj);
	});

	$config.addFilter("toSearchEntry", function (str) {
		return str
			.replace(/<a class="direct-link"[^>]*>#<\/a\>/g, "")
			.replace(/[\t]{2,}/g, "\t") // change \t\t\t\t\t\t to \t
			.replace(/[\n]{2,}/g, "\n"); // change \n\n\n\n\n to \n
	});

	$config.addFilter("humanReadableNum", function (num) {
		if (num || num === 0) {
			return HumanReadable.toHumanString(num);
		}
		return "";
	});

	$config.addFilter("commaNumber", function (num) {
		return commaNumber(num);
	});

	$config.addFilter("displayUrl", displayUrl);

	$config.addShortcode("templatelangs", function (languages, page, whitelist, anchor, isinline) {
		let parentTag = isinline ? "span" : "ul";
		let childTag = isinline ? "span" : "li";

		return `<${parentTag} class="inlinelist">${languages
			.filter((lang) => (!whitelist ? true : whitelist.indexOf(lang.ext) > -1))
			.map(
				(lang) =>
					`<${childTag} class="inlinelist-item${
						page.url == lang.url ? " active" : ""
					}"><a href="${lang.url}${anchor || ""}">${lang.name}${
						lang.ext ? ` <code>*.${lang.ext}</code>` : ""
					}</a></${childTag}>`,
			)
			.join(" ")}</${parentTag}>`;
	});

	// WebC migration: eleventy-version.webc
	$config.addShortcode("latestVersion", function (versions, config, prefix = "v") {
		for (let version of versions.sort((v1, v2) => compareVersion(v1.tag, v2.tag))) {
			if (version.channel && version.channel !== "latest") {
				continue;
			}
			if (!config.prerelease && version.prerelease) {
				continue;
			}

			return prefix + version.tag.substr(1);
		}
	});

	function randomizeArray(arr) {
		let a = arr.slice(0);
		if (process.env.DISABLE_RANDOM) {
			return a;
		}

		for (let i = a.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[a[i], a[j]] = [a[j], a[i]];
		}
		return a;
	}

	// Thanks to https://stackoverflow.com/questions/6274339/how-can-i-shuffle-an-array
	$config.addFilter("shuffle", (arr = [], sliceNum = undefined) => {
		if (Array.isArray(arr)) {
			if (!sliceNum) {
				return randomizeArray(arr);
			}
			return randomizeArray(arr).slice(0, sliceNum);
		}

		let keys = randomizeArray(Object.keys(arr));
		if (sliceNum) {
			keys = keys.slice(0, sliceNum);
		}

		let a = {};
		for (let key of keys) {
			a[key] = arr[key];
		}
		return a;
	});

	function getRandomArrayEntry(arr) {
		if (process.env.DISABLE_RANDOM) {
			return arr.at(0);
		}

		let index = Math.floor(Math.random() * arr.length);
		return arr.at(index);
	}

	// Thanks to https://stackoverflow.com/questions/6274339/how-can-i-shuffle-an-array
	$config.addFilter("randompick", (arr) => {
		if (Array.isArray(arr)) {
			return getRandomArrayEntry(arr);
		}

		let randkey = getRandomArrayEntry(Object.keys(arr));
		return arr[randkey];
	});

	$config.addFilter("getsize", (arr) => {
		if (Array.isArray(arr)) {
			return arr.length;
		}

		return Object.keys(arr).length;
	});

	$config.addShortcode("addToSampleSites", function () {
		return `<a href="https://github.com/11ty/docs/issues/new/choose"><strong>Want to add your site to this list?</strong></a>`;
	});

	function testimonialNameHtml(testimonial) {
		let avatarHtml = "";
		if (testimonial.avatarSource) {
			avatarHtml = shortcodes.getAvatarHtmlFromFullUrl(testimonial.avatarSource);
		} else if (testimonial.avatarUrl) {
			avatarHtml = shortcodes.getIndieAvatarHtml(testimonial.avatarUrl);
		}

		return avatarHtml + testimonial.name;
	}

	$config.addShortcode("testimonialNameHtml", testimonialNameHtml);

	$config.addShortcode("testimonial", function (testimonial) {
		let nameHtml = testimonialNameHtml(testimonial);
		return `<blockquote><p>${
			!testimonial.indirect ? `“` : ``
		}${testimonial.text}${!testimonial.indirect ? `” <span class="bio-source">—${shortcodes.link(testimonial.source, nameHtml)}</span>` : ``}</p></blockquote>`;
	});

	$config.addFilter("filterBusinessPeople", function (authors) {
		return Object.values(authors).filter((entry) => !!entry.business_url);
	});

	// Their business_url, preferring the matching entry from their built sites so the screenshot is shared with the rest of the site.
	$config.addFilter("businessSiteUrl", function (author) {
		let host = (url) => {
			try {
				return new URL(url).hostname.replace(/^www\./, "");
			} catch (e) {
				return undefined;
			}
		};

		let businessHost = host(author.business_url);
		let match = (author.sites || []).find(
			(site) => businessHost && host(site.url) === businessHost,
		);

		return match ? match.url : author.business_url;
	});

	$config.addFilter("isBusinessPerson", function (supporter) {
		return supporter && supporter.isMonthly && supporter.amount && supporter.amount.value >= 5;
	});

	$config.addFilter(
		"isSupporter",
		function (supporters, githubUsername, hardcodedOpencollectiveUsername) {
			let slug = {
				// hardcoded map for github => opencollective slugs
				"twitter:unabridgedsoft": "unabridged-software",
				philhawksworth: "phil-hawksworth",
				matuzo: "manuel-matuzovic",
				zachleat: "zach-leatherman",
				joshcrain: "guest-ceed59a4",
			}[githubUsername];

			if (!slug) {
				slug = hardcodedOpencollectiveUsername || githubUsername;
			}

			let supporter = findBy(supporters, "slug", slug);
			if (supporter && supporter.length) {
				return supporter.pop();
			}
			return false;
		},
	);

	$config.addFilter("toISO", (dateObj) => {
		// JSON data files (e.g. firehose.json) hand us date strings, not Date objects
		if (typeof dateObj === "string") {
			dateObj = parseDateString(dateObj);
		}
		return dateObj.toISOString();
	});

	$config.addFilter("newsDate", (dateObj, format = "yyyy LLLL dd") => {
		if (typeof dateObj === "string") {
			dateObj = parseDateString(dateObj);
		}
		// UTC so date-only strings keep the calendar date they were authored with
		return DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat(format);
	});

	$config.addFilter("objectFilterNot", (obj, compareKey) => {
		let newObj = {};
		for (let j in obj) {
			if (!obj[j][compareKey]) {
				newObj[j] = obj[j];
			}
		}
		return newObj;
	});

	$config.addFilter("rankSortByNumericKey", (arr, ...keys) => {
		return arr
			.filter((entry) => true)
			.sort((a, b) => {
				let aSum = 0;
				let bSum = 0;
				for (let key of keys) {
					aSum += a[key];
					bSum += b[key];
				}
				return aSum - bSum;
			});
	});

	$config.addFilter("calc", (sites, type, key, greaterThanOrEqualTo = 1) => {
		let sum = 0;
		let values = [];
		let keys;
		if (Array.isArray(key)) {
			keys = key;
		} else {
			keys = [key];
		}
		let count = 0;
		for (let site of sites) {
			let test = true;
			for (let key of keys) {
				if (isNaN(site[key]) || site[key] < greaterThanOrEqualTo) {
					test = false;
				}
			}
			if (test) {
				count++;
			}
			if (typeof site[key] === "number") {
				sum += site[key];
				values.push(site[key]);
			}
		}
		if (type === "count") {
			return count;
		}
		if (type === "mean") {
			return sum / values.length;
		}
		if (type === "median") {
			if (values.length > 0) {
				return values.sort((a, b) => b - a)[Math.floor(values.length / 2)];
			}
		}
	});

	$config.addFilter("findBy", findBy);

	$config.addFilter("findSiteDataByUrl", (url, sites) => {
		let sitesArr = sites;
		if (!Array.isArray(sitesArr)) {
			sitesArr = Object.values(sites);
		}

		for (let site of sitesArr) {
			if (!url || !site.url) {
				continue;
			}
			let lowerUrl = url.toLowerCase();
			let siteUrl = site.url.toLowerCase();
			if (lowerUrl === siteUrl || lowerUrl === `${siteUrl}/` || `${lowerUrl}/` === siteUrl) {
				return site;
			}
		}
	});

	$config.addFilter("repeat", (number, str) => {
		if (number > 0) {
			return str + new Array(number).join(str);
		}
		return "";
	});

	$config.addFilter("values", (obj) => {
		return Object.values(obj);
	});

	$config.addFilter("sortAuthors", (authors) => {
		return Object.values(authors)
			.filter((author) => !author.name.startsWith("twitter:"))
			.sort((a, b) => {
				return b.sites.length - a.sites.length;
			});
	});

	$config.addFilter("cleanAuthorName", cleanName);

	// GitHub authors from a page’s imported git history, oldest contribution first
	$config.addFilter("pageAuthors", (authors) => {
		if (!Array.isArray(authors)) {
			return [];
		}

		return authors.filter((author) => {
			// Only the api import route has a login (and therefore an avatar)
			return author?.url?.startsWith("https://github.com/") && !author.name.endsWith("[bot]");
		});
	});

	// Newest commit date from a page’s imported git history
	$config.addFilter("pageLastModified", (commits) => {
		if (!Array.isArray(commits)) {
			return;
		}

		return commits
			.map((commit) => commit.date)
			.filter(Boolean)
			.sort()
			.pop();
	});

	$config.addFilter("head", (arr, num) => {
		return num ? arr.slice(0, num) : arr;
	});

	$config.addFilter("headafter", (arr, num) => {
		return num ? arr.slice(num) : arr;
	});

	$config.addFilter("filterSupportersActive", (supporters) => {
		// workaround a bug in the open collective API
		const ALLOWED_SLUGS = ["superluxuryreps"];

		return supporters.filter((supporter) => {
			return ALLOWED_SLUGS.includes(supporter.slug) || supporter.status === "ACTIVE";
		});
	});

	// Sort an object that has `order` props in values. Return an array
	$config.addFilter("sortObjectByOrder", (obj) => {
		let arr = [];
		for (let key in obj) {
			arr.push(obj[key]);
		}
		return arr.sort((a, b) => {
			return (b.order || 0) - (a.order || 0);
		});
	});

	// Ranked sites first (lowest rank wins), unranked sites after in random order.
	$config.addFilter("sortBySpeedlifyRank", (obj, ranks = {}) => {
		return randomizeArray(Object.values(obj)).sort((a, b) => {
			return (ranks[a.demo] ?? Infinity) - (ranks[b.demo] ?? Infinity) || 0;
		});
	});

	// Case insensitive check an object for a key
	$config.addFilter("has", objectHas);

	let slugify = $config.getFilter("slugify");

	// Case insensitive check an object for a key
	$config.addShortcode("authorLink", (authors, name) => {
		let html = [];

		if (name) {
			let isAuthor = objectHas(authors, name);
			if (isAuthor) {
				html.push(`<a href="/authors/${slugify(name)}/" class="nowrap">`);
			} else {
				html.push(`<span class="nowrap">`);
			}
			html.push(shortcodes.communityAvatar(name));
			html.push(name);
			if (isAuthor) {
				html.push("</a>");
			} else {
				html.push("</span>");
			}
		}

		return html.join("");
	});

	$config.addFilter("convertCommunityLinkToSiteCard", function ({ url, author, title }) {
		/*
communityLinks:
- url: https://www.pborenstein.com/posts/collections/
  author: pborenstein
  title: Working with Collections

to:

<div class="sites-site-vert">
  <a href="{{ site.url }}" class="elv-externalexempt">
    <div class="sites-screenshot-container">
      {% getScreenshotHtml "", site.url %}
    </div>
  </a>
</div> */

		return {
			url,
			// author removed, the great twitter prune of 2025
			name: title,
			fileSlug: slugify(url),
		};
	});

	$config.addShortcode("youtubeEmbed", function (slug, label, startTime) {
		if (label) {
			label = label.replace(/"/g, "");
		}

		let readableStartTime = "";
		if (startTime) {
			let t = parseInt(startTime, 10);
			let minutes = Math.floor(t / 60);
			let seconds = t % 60;
			readableStartTime = `${minutes}m${seconds}s`;
		}
		let fallback = `https://i.ytimg.com/vi/${slug}/maxresdefault.jpg`;

		// hard-coded fallback
		if (slug === "pPkWxn0TF9w") {
			fallback = `https://img.youtube.com/vi/${slug}/hqdefault.jpg`;
		}

		return `<div><is-land on:visible import="/js/lite-yt-embed.js" class="fluid"><lite-youtube videoid="${slug}"${
			startTime ? ` params="start=${startTime}"` : ""
		} playlabel="Play${label ? `: ${label}` : ""}" style="background-image:url('${fallback}')">
	<a href="https://youtube.com/watch?v=${slug}" class="elv-externalexempt lty-playbtn" title="Play Video"><span class="lyt-visually-hidden">Play Video${
		label ? `: ${label}` : ""
	}</span></a>
</lite-youtube><a href="https://youtube.com/watch?v=${slug}${
			startTime ? `&t=${startTime}` : ""
		}">${label || "Watch on YouTube"}${
			readableStartTime ? ` <code>▶${readableStartTime}</code>` : ""
		}</a></is-land></div>`;
	});

	$config.addFilter("packageManagerCodeTransform", (content, type) => {
		if (type === "yarn") {
			return content.replaceAll("npx @11ty/", "yarn exec ");
		} else if (type === "pnpm") {
			return content.replaceAll("npx @11ty/", "pnpm exec ");
		}
		return content;
	});

	$config.addFilter("opencollectiveTier", (supporters = [], tier = undefined) => {
		return supporters.filter((s) => s.isMonthly && (!tier || s?.tier?.slug == tier));
	});

	/*
	 * JavaScript Pretty Date
	 * Copyright (c) 2011 John Resig (ejohn.org)
	 * Licensed under the MIT and GPL licenses.
	 *
	 * Floor for minutes/hours, Round for days and weeks
	 */
	$config.addFilter("timeDiff", (dateStr) => {
		let diff = (Date.now() - Date.parse(dateStr)) / 1000;
		let day_diff = Math.round(diff / 86400);

		if (isNaN(day_diff) || day_diff < 0 || day_diff >= 31) {
			return;
		}

		let result =
			(day_diff == 0 &&
				((diff < 60 && "now") ||
					(diff < 120 && "1 minute ago") ||
					(diff < 3600 && Math.floor(diff / 60) + " minutes ago") ||
					(diff < 7200 && "1 hour ago") ||
					(diff < 86400 && Math.floor(diff / 3600) + " hours ago"))) ||
			(day_diff == 1 && "1 day ago") || // Yesterday
			(day_diff < 7 && day_diff + " days ago") ||
			(day_diff <= 11 && "1 week ago") ||
			(day_diff < 31 && Math.round(day_diff / 7) + " weeks ago");

		return result;
	});

	$config.addFilter("normalizeVersion", (version = "") => {
		if (version.startsWith("v")) {
			return version.slice(1);
		}
		return version;
	});

	// Luxon adapter instead of the default, which needs Temporal (Node 26+).
	$config.setDateTimeZone("America/Chicago", {
		adapter: (parts, zone) => DateTime.fromObject(parts, { zone }).toJSDate(),
	});
}

export const config = {
	dir: {
		input: "src",
	},
	templateFormats: ["html", "njk", "md", "11ty.js"],
	markdownTemplateEngine: "njk",
	htmlTemplateEngine: "njk",
};
