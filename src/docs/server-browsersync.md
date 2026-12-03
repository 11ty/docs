---
eleventyNavigation:
  key: Browsersync
  parent: Watch and Serve
---

# Browsersync

## Eleventy Browsersync Plugin {% addedin "2.0.0" %}

{% callout "warn", "md", "Deprecated" %}The `@11ty/eleventy-server-browsersync` plugin is deprecated. You can use `browser-sync` directly or the included [Eleventy Dev Server](/docs/dev-server/) instead. Related: [GitHub #4462](https://github.com/11ty/buildawesome/issues/4462).{% endcallout %}

You can swap back to Browsersync using the `setServerOptions` configuration API and the [`@11ty/eleventy-server-browsersync` package](https://github.com/11ty/eleventy-server-browsersync).

First, install it:

```bash
npm install @11ty/eleventy-server-browsersync
```

Then, enable it in your configuration file:

{% set codeContent %}

```js
export default function(eleventyConfig) {
	eleventyConfig.setServerOptions({
		module: "@11ty/eleventy-server-browsersync",

		// Default Browsersync options shown:
		port: 8080,
		open: false,
		notify: false,
		ui: false,
		ghostMode: false,

		// Opt-out of the Browsersync snippet
		// snippet: false,
	});
};
```

{% endset %}
{% include "snippets/configDefinition.njk" %}

View the [full list of Browsersync options](https://browsersync.io/docs/options).

<div class="youtube-related">
	{%- youtubeEmbed "7hER8HddlhQ", "Fallback to browsersync (Weekly №4)", "235" -%}
</div>

## Use Browsersync Directly

### Command Line

Run Eleventy with `--watch` and point Browsersync at your output folder:

```bash
npx @11ty/eleventy --watch
```

```bash
npx browser-sync start --server _site --files _site
```

View the [Browsersync command line documentation](https://browsersync.io/docs/command-line).

### Configuration {% addedin "4.0.0-alpha.13" %}

Pass a server module directly to `setServerOptions` to use the `browser-sync` package without a plugin.

```bash
npm install browser-sync
```

{% set codeContent %}

```js
import BrowserSync from "browser-sync";

export default function ($config) {
	$config.setServerOptions({
		module: {
			getServer(name, dir) {
				let bs = BrowserSync.create();
				return {
					serve: (port) => bs.init({
						server: dir,
						port,
						open: false,
						notify: false,
						ui: false,
						ghostMode: false,
					}),
					reload: ({ subtype } = {}) => bs.reload(subtype === "css" ? "*.css" : undefined),
					sendError() {},
					close: () => bs.exit(),
				};
			},
		},
	});
}
```

{% endset %}
{% include "snippets/configDefinition.njk" %}

View the [full list of Browsersync options](https://browsersync.io/docs/options).

## Older Versions of Eleventy

Check out the [previous version docs](https://v2.11ty.dev/docs/server-browsersync/) to learn how to override Browsersync server options or opt-out of the Browsersync JavaScript snippet.

### `setBrowserSyncConfig`

`eleventyConfig.setBrowserSyncConfig` was the previous Configuration API method used in versions of Eleventy prior to v2. It was changed to be a no-op in Eleventy v2 (it has no functional purpose).
