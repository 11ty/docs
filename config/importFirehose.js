import fs from "node:fs";
import Fetch from "@11ty/eleventy-fetch";
import { Importer } from "@11ty/import";

const OUTPUT_PATH = "src/_data/firehose.json";
// Newest entries kept, the page and the feed render all of them
const LIMIT = 50;

let importer = new Importer();
// Entries are saved to the data file, never written as posts
importer.setDryRun(true);
importer.setAssetReferenceType("disabled");
importer.setCacheDuration("12h"); // note that cache is persisted on CI server
// The `github` source authenticates with `GITHUB_TOKEN`
process.env.GITHUB_TOKEN ??= process.env.GITHUB_READ_TOKEN;

// The Eleventy Activity Feed
importer.addSource("youtubeUser", {
	label: "YouTube",
	url: "UCskGTioqrMBcw8pd14_334A",
}); // Eleventy
importer.addSource("atom", {
	label: "Blog",
	url: "https://www.11ty.dev/blog/feed.xml",
});
importer.addSource("atom", {
	label: "Quick Tips",
	url: "https://build.awesome.me/docs/quicktips/feed.xml",
});
importer.addSource("atom", {
	label: "11ty Bundle",
	url: "https://11tybundle.dev/feed.xml",
});
// Warning: at time of writing Eleventy has 51 repos, beware if this grows beyond the max of 100
const PER_PAGE = 100; // max: 100
let githubOrgRepos = await Fetch(`https://api.github.com/orgs/11ty/repos?per_page=${PER_PAGE}`, {
	type: "json",
	duration: "12h",
	directory: ".cache/eleventy-fetch/",
	fetchOptions: {
		headers: {
			Authorization: `bearer ${process.env.GITHUB_READ_TOKEN}`,
		},
	},
});

for (let repository of githubOrgRepos) {
	if (repository.visibility === "public") {
		// The releases Atom feed has only edit dates, the API has publish dates
		importer.addSource("github", {
			label: `GitHub Releases [${repository.full_name}]`,
			url: repository.full_name,
		});
	}
}

let entries = await importer.getEntries({ contentType: "html" });

let filtered = entries.filter((entry) => {
	// Skip draft releases and releases without notes
	if (
		entry.sourceLabel.startsWith("GitHub Releases [") &&
		(entry.status === "draft" || !(entry.content || "").trim())
	) {
		return false;
	}

	// Skip entries that start with <del>
	return (
		!(entry.title || "").trim().startsWith("<del>") &&
		!(entry.content || "").trim().startsWith("<del>")
	);
});

// Entries arrive newest first
let newest = filtered.slice(0, LIMIT);
// The sidebar callout always needs the latest 11ty Bundle issue
let isBundle = (entry) => entry.sourceLabel === "11ty Bundle";
if (!newest.some(isBundle)) {
	let latestBundle = filtered.find(isBundle);
	if (latestBundle) {
		newest.push(latestBundle);
	}
}

let data = newest
	// Only the fields the page and the feed render, `source` is a class instance
	.map(({ sourceLabel, title, url, content, date, authors }) => {
		return {
			sourceLabel,
			title,
			url,
			content: content || "",
			date,
			authors: (authors || []).map((author) => ({ name: author.name })),
		};
	});

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(data, null, "\t"));

importer.logResults();
console.log(`Wrote ${data.length} entries to ${OUTPUT_PATH}`);
