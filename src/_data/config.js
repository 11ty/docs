// Set to true to load the advent calendar from advent-calendar.11ty.dev instead of the local copies.
const adventHotlink = false;
const adventOrigin = "https://advent-calendar.11ty.dev/";

export default {
	outdated: false,
	prerelease: true,
	githubEdit: "https://github.com/11ty/docs/tree/main/",
	now: new Date(),
	env: process.env.NODE_ENV,
	origin: "https://build.awesome.me", // important: no trailing slash on URL
	kickstarterUrl: "https://www.kickstarter.com/projects/fontawesome/build-awesome-pro?ref=43ttgb",
	advent: {
		css: adventHotlink ? `${adventOrigin}advent-scroll.css` : "/css/advent-scroll.css",
		door: adventHotlink ? `${adventOrigin}advent-door.js` : "/js/advent-door.js",
		scroll: adventHotlink ? `${adventOrigin}advent-scroll.js` : "/js/advent-scroll.js",
	},
	kickstarterCloseDate: new Date("2026-05-28T21:00:00Z").toISOString(),
};
