// Card styles for content loaded after JavaScript; layout needed before it lives in advent-container.css.
const css = `
advent-container>advent-door{--advent-door-back:light-dark(#eadcc6,#6b5843)}
advent-container>advent-door{--advent-container-accent:#146ebe;--advent-container-link:light-dark(var(--advent-container-accent),#7fb6ff)}
advent-container>advent-door::part(contents){padding:1em 2.6em 1em 1.4em;background:var(--advent-container-card,light-dark(#fff,#1c2027));color:var(--advent-container-ink,light-dark(#16181d,#eceff3))}
advent-container>advent-door:has(.cta)::part(contents){padding-block-end:4.4em}
advent-container>advent-door h2{font-family:var(--advent-door-font,inherit);font-size:1.25em;line-height:1.2;font-weight:700;letter-spacing:normal;margin:.2em 0 .4em;padding:0;border:0}
advent-container>advent-door p{margin:0 0 .6em;font-size:.95em}
advent-container>advent-door small{color:var(--advent-container-muted,light-dark(#555c66,#a9b0ba));font-weight:600;font-size:.75em;text-transform:uppercase;letter-spacing:.08em}
advent-container>advent-door .cta{position:absolute;inset-block-end:1em;inset-inline:1.4em 1em;display:flex;align-items:center;gap:1em}
advent-container>advent-door .cta a{display:flex;align-items:center;gap:.35em;font-family:var(--advent-door-font,inherit);font-weight:700;font-size:.85em;color:var(--advent-container-link)}
advent-container>advent-door .cta a:last-child{margin-inline-start:auto;gap:.4em;padding:.5em 1em;border-radius:.4em;font-size:1em;background:var(--advent-container-accent);color:#fff;text-decoration:none}
advent-container>advent-door .cta a:last-child::after{content:"→"}
advent-container>advent-door .cta a:last-child :is(wa-icon,[data-icon]){color:inherit}
advent-container>advent-door .cta a:last-child:hover{background:color-mix(in srgb,var(--advent-container-accent) 80%,#000)}
advent-container>advent-door .cta a:focus-visible{outline:3px solid var(--advent-door-focus,#ffc94a);outline-offset:2px}
/* Button color follows the door's brand, darkened for 4.5:1 contrast with white text; links use the brand color itself on dark cards. */
advent-container>advent-door:has(> [data-brand]:is(wa-icon[name=build-awesome],[data-icon=build-awesome])){--advent-container-accent:#00805a;--advent-container-link:light-dark(#00805a,#00a776)}
advent-container>advent-door:has(> [data-brand]:is(wa-icon[name=font-awesome],[data-icon=font-awesome])){--advent-container-accent:#2f6fc4;--advent-container-link:light-dark(#2f6fc4,#548cd8)}
advent-container>advent-door:has(> [data-brand]:is(wa-icon[name=web-awesome],[data-icon=web-awesome])){--advent-container-accent:#c9471f;--advent-container-link:light-dark(#c9471f,#f36945)}
advent-container>advent-door [data-icon]{height:1em;width:auto;vertical-align:-.125em;fill:currentColor}
advent-container .brand{white-space:nowrap}
advent-container :is(wa-icon[family=brands][name=build-awesome],[data-icon=build-awesome]){color:#00a776}
advent-container :is(wa-icon[family=brands][name=font-awesome],[data-icon=font-awesome]){color:#548cd8}
advent-container :is(wa-icon[family=brands][name=web-awesome],[data-icon=web-awesome]){color:#f36945}
advent-container>advent-door>[slot=front][data-brand]{inset:0;margin:auto;width:1em;height:1em;font-size:10em;color:#000;opacity:.12;pointer-events:none}
`;

// Wraps <advent-door> elements: fills unlocked doors from a JSON `src`, puts a `[data-heading]` card before today's door and scrolls it into view.
export class AdventContainer extends HTMLElement {
	static tagName = "advent-container";

	static define(tag = this.tagName) {
		if (!customElements.get(tag)) {
			customElements.define(tag, this);
			// Light DOM content, so the sheet goes on the document.
			let sheet = new CSSStyleSheet();
			sheet.replaceSync(css);
			document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
		}
	}

	#timer;

	constructor() {
		super();
		this.addEventListener("click", (e) => {
			if (e.target.closest("[data-today]")) {
				this.scrollToToday();
			}
		});
	}

	get doors() {
		return [...this.querySelectorAll(":scope > advent-door")];
	}

	// The latest unlocked door.
	get today() {
		return this.doors.findLast((door) => !door.locked);
	}

	async connectedCallback() {
		await customElements.whenDefined("advent-door");
		// The heading card sits just before today's door.
		let heading = this.querySelector(":scope > [data-heading]");
		if (heading && this.today) {
			this.today.before(heading);
		}
		this.#reveal();
		await this.load();
	}

	// Centers today's door, then opens it once the scroll settles.
	async scrollToToday() {
		let door = this.today;
		if (!door) {
			return;
		}
		let left = this.#offset(door);
		if (Math.abs(left) > 1) {
			let smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
			let done = new Promise((resolve) => {
				this.addEventListener("scrollend", resolve, { once: true });
				// Fallback for browsers without `scrollend`.
				setTimeout(resolve, 1000);
			});
			this.scrollBy({ left, behavior: smooth ? "smooth" : "instant" });
			await done;
		}
		await door.toggle(true);
	}

	// Horizontal distance from the row's center to the element's center.
	#offset(el) {
		let view = this.getBoundingClientRect();
		let rect = el.getBoundingClientRect();
		return rect.left + rect.width / 2 - (view.left + view.width / 2);
	}

	disconnectedCallback() {
		clearTimeout(this.#timer);
	}

	async load() {
		clearTimeout(this.#timer);
		let src = this.getAttribute("src");
		if (src) {
			let url = new URL(src, document.baseURI);
			let res = await fetch(url, { cache: "no-store" });
			if (!res.ok) {
				throw new Error(`Advent content failed to load (${res.status}): ${url}`);
			}
			let { doors = [] } = await res.json();
			for (let entry of doors) {
				this.#fill(entry, url);
			}
		}
		// Fetch again when the next door unlocks.
		let next = this.doors.find((door) => door.locked);
		if (next) {
			this.#timer = setTimeout(
				() => this.load(),
				Math.min(next.unlockDate - Date.now() + 1000, 2 ** 31 - 1),
			);
		}
	}

	// Locked doors are skipped so their content never reaches the DOM.
	#fill(entry, base) {
		let door = this.querySelector(`:scope > advent-door[day="${entry.day}"]`);
		if (!door) {
			return;
		}
		// The brand hint shows on the door face, even while locked.
		if (entry.brand && !door.querySelector(":scope > [data-brand]")) {
			let wa = document.createElement("wa-icon");
			wa.setAttribute("family", "brands");
			wa.setAttribute("name", entry.brand);
			let fragment = new DocumentFragment();
			fragment.append(wa);
			let icon = this.#icons(fragment).firstElementChild;
			icon.slot = "front";
			icon.setAttribute("data-brand", "");
			door.prepend(icon);
		}
		if (door.locked || door.hasAttribute("data-loaded")) {
			return;
		}
		for (let [name, value] of Object.entries(entry.attributes || {})) {
			door.setAttribute(name, value);
		}
		// Image paths resolve against the JSON's URL so they can be hosted alongside it.
		if (entry.image) {
			door.style.setProperty("--advent-door-image", `url("${new URL(entry.image, base)}")`);
		}
		if (entry.imagePosition) {
			door.style.setProperty("--advent-door-image-position", entry.imagePosition);
		}
		door.append(this.#parse(entry.html));
		if (entry.confetti) {
			let slot = document.createElement("div");
			slot.slot = "confetti";
			slot.append(this.#parse(entry.confetti));
			door.append(slot);
			if (!door.hasAttribute("confetti")) {
				door.setAttribute("confetti", "");
			}
		}
		door.setAttribute("data-loaded", "");
	}

	// A child with a matching `slot` (e.g. `<svg slot="build-awesome">`) stands in for `<wa-icon name="build-awesome">`.
	#parse(html = "") {
		return this.#icons(document.createRange().createContextualFragment(html));
	}

	#icons(fragment) {
		for (let wa of fragment.querySelectorAll("wa-icon")) {
			let name = wa.getAttribute("name");
			let src = this.querySelector(`:scope > [slot="${CSS.escape(name)}"]`);
			if (!src) {
				continue;
			}
			let icon = src.cloneNode(true);
			icon.removeAttribute("slot");
			icon.setAttribute("data-icon", name);
			// Sprite references don't resolve inside advent-door's shadow root (confetti), so inline the symbol.
			for (let use of icon.querySelectorAll("use")) {
				let symbol = document.getElementById(
					(use.getAttribute("href") || use.getAttribute("xlink:href") || "").slice(1),
				);
				if (symbol) {
					if (!icon.hasAttribute("viewBox") && symbol.hasAttribute("viewBox")) {
						icon.setAttribute("viewBox", symbol.getAttribute("viewBox"));
					}
					use.replaceWith(...[...symbol.childNodes].map((n) => n.cloneNode(true)));
				}
			}
			let label = wa.getAttribute("label");
			if (label) {
				icon.setAttribute("aria-label", label);
				icon.setAttribute("role", "img");
				icon.removeAttribute("aria-hidden");
			} else {
				icon.setAttribute("aria-hidden", "true");
			}
			wa.replaceWith(icon);
		}
		return fragment;
	}

	// Centers the heading card; without one, scrolls only when today's door is cut off so the row doesn't jump.
	#reveal() {
		let heading = this.querySelector(":scope > [data-heading]");
		let target = heading || this.today;
		if (!target) {
			return;
		}
		let view = this.getBoundingClientRect();
		let rect = target.getBoundingClientRect();
		if (heading || rect.left < view.left || rect.right > view.right) {
			this.scrollLeft += this.#offset(target);
		}
	}
}

AdventContainer.define();
