// Icons: Font Awesome Free 7.0.0 (CC BY 4.0), https://fontawesome.com/license/free
const STAR =
	"M309.5-18.9c-4.1-8-12.4-13.1-21.4-13.1s-17.3 5.1-21.4 13.1L193.1 125.3 33.2 150.7c-8.9 1.4-16.3 7.7-19.1 16.3s-.5 18 5.8 24.4l114.4 114.5-25.2 159.9c-1.4 8.9 2.3 17.9 9.6 23.2s16.9 6.1 25 2L288.1 417.6 432.4 491c8 4.1 17.7 3.3 25-2s11-14.2 9.6-23.2L441.7 305.9 556.1 191.4c6.4-6.4 8.6-15.8 5.8-24.4s-10.1-14.9-19.1-16.3L383 125.3 309.5-18.9z";

const PLATE = `<svg viewBox="-20 -20 40 40" aria-hidden="true">
<defs>
<radialGradient id="pl" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#f9dc86"/><stop offset=".55" stop-color="#c8921d"/><stop offset="1" stop-color="#6e4704"/></radialGradient>
<radialGradient id="cs" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<circle cx="2.5" cy="3.5" r="18" fill="url(#cs)"/>
<circle r="14.5" fill="url(#pl)" stroke="#5e3b00" stroke-width=".7"/>
<circle r="12.6" fill="none" stroke="#fff3c4" stroke-opacity=".45" stroke-width=".6"/>
<circle cx="2.4" cy="3.2" r="9" fill="#000" opacity=".28"/>
</svg>`;

const BALL = `<svg viewBox="-10 -10 20 20" aria-hidden="true">
<defs><radialGradient id="bl" cx=".36" cy=".3" r=".72"><stop offset="0" stop-color="#fff8dc"/><stop offset=".28" stop-color="#f7d35e"/><stop offset=".72" stop-color="#b98411"/><stop offset="1" stop-color="#5e3b00"/></radialGradient></defs>
<circle r="9.6" fill="url(#bl)"/>
<g class="star"><g class="turn"><path d="${STAR}" transform="translate(-4.58 -4.09) scale(.0159)" fill="#8f6205" opacity=".55"/><path d="${STAR}" transform="translate(-4.93 -4.44) scale(.0159)" fill="none" stroke="#fff4c8" stroke-opacity=".6" stroke-width="28"/></g></g>
<ellipse class="glint" cx="-3.7" cy="-4.5" rx="3.1" ry="1.8" transform="rotate(-38 -3.7 -4.5)" fill="#fff"/>
</svg>`;

const LOCK = `<svg viewBox="0 -32 384 544" aria-hidden="true"><path fill="currentColor" d="M128 96l0 64 128 0 0-64c0-35.3-28.7-64-64-64s-64 28.7-64 64zM64 160l0-64C64 25.3 121.3-32 192-32S320 25.3 320 96l0 64c35.3 0 64 28.7 64 64l0 224c0 35.3-28.7 64-64 64L64 512c-35.3 0-64-28.7-64-64L0 224c0-35.3 28.7-64 64-64z"/></svg>`;

const css = `
:host{--_c:var(--advent-door-color,#c81d3a);--_ink:var(--advent-door-ink,#fff);--_r:var(--advent-door-radius,10px);--_a:var(--advent-door-angle,-100deg);--_th:var(--advent-door-thickness,4px);display:grid;position:relative;perspective:var(--advent-door-perspective,3000px);min-height:var(--advent-door-min-height,8em);border-radius:var(--_r);-webkit-tap-highlight-color:transparent}
.contents{position:relative;isolation:isolate;min-height:inherit;border-radius:inherit;box-shadow:inset 0 3px 12px rgb(0 0 0/.3);box-sizing:border-box;overflow:hidden}.contents::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--advent-door-image,none) var(--advent-door-image-position,right top / auto 90%) no-repeat;opacity:var(--advent-door-image-opacity,.15);pointer-events:none}
:host(:not([open]):not([data-animating])) .contents{visibility:hidden}
.inner{transform-origin:30% 50%}
.close{all:unset;position:absolute;top:.4em;right:.4em;width:2em;height:2em;display:grid;place-items:center;border-radius:50%;cursor:pointer;opacity:.55;transition:opacity .2s,background-color .2s}
.close::before{content:"";position:absolute;inset:-.35em}
.close:hover{opacity:1;background-color:color-mix(in srgb,currentColor 10%,transparent)}
.close:focus-visible{opacity:1;outline:3px solid var(--advent-door-focus,#ffc94a);outline-offset:2px}
.close svg,::slotted([slot=close]){display:block;width:1em;height:1em}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(0 0 0/.6),rgb(0 0 0/.2) 55%,rgb(0 0 0/.05));pointer-events:none;opacity:1}
:host([open]) .shade{opacity:0}
.glow,.peek{position:absolute;z-index:1;top:8%;bottom:8%;right:-3px;width:16px;border-radius:10px;background:var(--advent-door-glow,#ffe08a);filter:blur(7px);opacity:0;pointer-events:none}
.peek{transition:opacity .35s ease}
:host([data-animating]) .peek{transition:none}
:host(:not([open]):not([data-locked]):not([data-animating]):not([data-just-closed]):hover) .peek,:host(:not([open]):not([data-locked]):not([data-animating])) .peek:has(~ .door:focus-visible){opacity:.6}
/* Contents follow the door in the DOM so Tab reaches them after opening; z-index keeps the door on top. */
.door{all:unset;position:absolute;inset:0;z-index:1;cursor:pointer;transform-style:preserve-3d;transform-origin:left center;transition:transform .35s cubic-bezier(.3,.7,.3,1);border-radius:inherit}
.door:focus-visible{outline:3px solid var(--advent-door-focus,#ffc94a);outline-offset:3px}
:host(:not([open]):not([data-locked]):not([data-animating])) .door:hover{transform:rotateY(-8deg)}
.depth{position:absolute;inset:0;transform-style:preserve-3d;transform-origin:left center;border-radius:inherit;transform:scaleZ(var(--advent-door-depth,.45))}
:host([open]) .depth{transform:scaleZ(.02)}
.leaf{position:absolute;inset:0;transform-style:preserve-3d;transform-origin:left center;border-radius:inherit}
:host([open]) .leaf{transform:rotateY(var(--_a))}
:host([open]) .door{pointer-events:none}
:host([open]) .leaf{pointer-events:auto}
:host([open]) .star{opacity:0}
.face,.back{position:absolute;inset:0;border-radius:inherit;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-sizing:border-box}
.back{overflow:hidden}
.face{transform-style:preserve-3d;background:var(--_c);color:var(--_ink);border:2px dashed color-mix(in srgb,var(--_ink) 55%,transparent);box-shadow:0 2px 0 rgb(0 0 0/.2)}
.back{transform:translateZ(calc(var(--_th) * -1)) rotateY(180deg);background:repeating-linear-gradient(115deg,rgb(120 90 50/.06) 0 2px,transparent 2px 7px),linear-gradient(90deg,var(--advent-door-back,#eadcc6),color-mix(in srgb,var(--advent-door-back,#eadcc6) 80%,#000))}
.edge{position:absolute;top:calc(var(--_r) * .5);bottom:calc(var(--_r) * .5);right:0;width:var(--_th);transform-origin:right center;transform:rotateY(-90deg);background:linear-gradient(90deg,#c9ad83,#e5d3b4 50%,#b99c71);border-radius:2px}
:host(:not([open]):not([data-animating])) .edge{visibility:hidden}
/* Face doesn't clip so hinges can sit on its border; these round their own corners. */
::slotted([slot=front]){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:calc(var(--_r) - 2px)}
.panel{position:absolute;inset:.55em;border-radius:max(2px,calc(var(--_r) - 4px));box-shadow:inset 2px 2px 0 rgb(255 255 255/.3),inset -2px -2px 0 rgb(0 0 0/.25),0 0 0 1px rgb(0 0 0/.06);pointer-events:none}
.tint{position:absolute;inset:0;border-radius:calc(var(--_r) - 2px);background:#000;opacity:0;pointer-events:none}
:host([open]) .tint{opacity:.35}
.hinge{position:absolute;left:-1px;width:.42em;height:1.25em;border-radius:0 .18em .18em 0;background:linear-gradient(90deg,#7d7f86,#e3e5ea 45%,#8d8f96);box-shadow:1px 1px 1px rgb(0 0 0/.3)}
.hinge::after{content:"";position:absolute;left:.12em;top:.15em;bottom:.15em;width:.1em;border-radius:.05em;background:rgb(0 0 0/.25)}
.hinge.t{top:13%}.hinge.b{bottom:13%}
/* Date: a little desk-calendar page, like 📅. */
.date{position:absolute;left:50%;top:50%;font-size:.75em;transform:translate(-50%,-50%);width:4.2em;border-radius:.45em;background:#fff;color:#1b1c20;text-align:center;font-family:var(--advent-door-font,system-ui,sans-serif);box-shadow:0 .15em 0 #d9d4cc,0 .3em .8em rgb(0 0 0/.3)}
.date[hidden]{display:none}.date{backface-visibility:hidden;-webkit-backface-visibility:hidden;transition:transform .3s,box-shadow .3s}:host([open]) .date{transform:translate(-50%,-50%) translateZ(.35em);box-shadow:0 .15em 0 #d9d4cc,0 .25em 0 #c4beb4,0 .6em 1.2em rgb(0 0 0/.35)}
:host([data-locked]) .date>:not(.status){opacity:.45}:host([data-locked]) .face{background:color-mix(in srgb,var(--_c) 85%,#000)}
.mon{display:block;height:1.35em;line-height:1.5em;border-radius:.45em .45em 0 0;background:var(--advent-door-date-accent,#e23b4b);color:#fff;font-size:.8em;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.mon:empty{height:.7em}
.date::before,.date::after{content:"";position:absolute;top:-.3em;width:.36em;height:.6em;border-radius:.2em;background:linear-gradient(90deg,#6b6f78,#d6d9df 50%,#6b6f78);box-shadow:0 1px 1px rgb(0 0 0/.35)}
.date::before{left:1em}.date::after{right:1em}
.num{display:block;padding:.08em 0 .14em;font-size:2.2em;font-weight:800;line-height:1.1;letter-spacing:-.03em}
.knob{--_ks:var(--advent-door-knob-size,2.4em);position:absolute;right:.25em;top:50%;width:var(--_ks);height:var(--_ks);margin-top:calc(var(--_ks) / -2);transform-style:preserve-3d;pointer-events:none}
.knob>*{position:absolute;inset:0;margin:auto;transform-style:preserve-3d}
.knob svg{display:block;width:100%;height:100%;overflow:visible}
.plate{position:absolute;right:.25em;top:50%;width:var(--advent-door-knob-size,2.4em);height:var(--advent-door-knob-size,2.4em);margin-top:calc(var(--advent-door-knob-size,2.4em) / -2);pointer-events:none}
.plate svg{display:block;width:100%;height:100%;overflow:visible}
.neck i{position:absolute;inset:0;margin:auto;width:30%;height:30%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f0c450,#a06c08 60%,#5e3b00);transform:translateZ(calc(var(--_ks) * .08))}
/* Stem: one plane along the knob's axis, shaded like a cylinder. */
.neck b{position:absolute;left:50%;top:35%;height:30%;width:calc(var(--_ks) * .4);border-radius:0 45% 45% 0 / 0 50% 50% 0;transform-origin:0 50%;transform:translateZ(calc(var(--_ks) * .08)) rotateY(-90deg);background:linear-gradient(#5e3b00,#c8921d 20%,#f6d77a 38%,#c8921d 60%,#6e4704 90%,#4a2e00)}
.ball{width:50%;height:50%;transform:translateZ(calc(var(--_ks) * .58))}
:host([open]) .ball{transform:translateZ(calc(var(--_ks) * .58)) rotateY(calc(var(--_a) * -1))}
.turn{transform-box:fill-box;transform-origin:center}
/* Hover: knob turns a smidge. On .star so it never fights the .turn animation. */
.star{transform-box:fill-box;transform-origin:center;transition:transform .35s cubic-bezier(.3,.7,.3,1)}
:host(:not([open]):not([data-locked]):not([data-animating])) .door:hover .star,:host([open][data-animating]) .star{transform:rotate(-18deg)}
.glint{opacity:.75;transition:opacity .3s}
.door:hover .glint,.door:focus-visible .glint{opacity:1}
/* Lock badge pinned to the calendar's corner. */
.status{position:absolute;right:-.5em;bottom:-.5em;display:grid;place-items:center;width:1.5em;height:1.5em;border-radius:50%;background:#1b1c20;color:#fff;box-shadow:0 .1em .3em rgb(0 0 0/.35)}
.status svg{width:.75em;height:.85em}
.status span{display:none}
.status[hidden]{display:none}
:host([data-locked]) .door{cursor:not-allowed}
.fx{position:absolute;inset:0;pointer-events:none;z-index:2}
.bit{position:absolute;left:0;top:0;line-height:0;will-change:transform,opacity}
.bit svg,.bit img{display:block;height:1em;width:auto;max-width:1.4em;fill:currentColor}
.bit i{display:block;height:1em;max-width:1.4em;line-height:1}
.bit .paper{width:.6em;background:currentColor;border-radius:.1em}
.bit .paper.dot{height:.6em;border-radius:50%}
`;

export class AdventDoor extends HTMLElement {
	static tagName = "advent-door";
	static observedAttributes = ["open", "unlock", "day"];
	// Override for previews/tests.
	static now = () => new Date();

	static define(tag = this.tagName) {
		if (!customElements.get(tag)) {
			customElements.define(tag, this);
		}
	}

	#el = {};
	#anims = [];
	#bits = [];
	#timer;

	get open() {
		return this.hasAttribute("open");
	}

	set open(v) {
		this.toggleAttribute("open", Boolean(v));
	}

	// `unlock` is YYYY-MM-DD (local midnight) or a date-time with an offset, e.g. 2026-12-03T00:00-06:00.
	get unlockDate() {
		let v = this.getAttribute("unlock") || "";
		if (v.includes("T")) {
			let d = new Date(v);
			return isNaN(d) ? null : d;
		}
		return this.#calendarDate;
	}

	// The calendar day as written, so labels don't shift with the visitor's time zone.
	get #calendarDate() {
		let [y, m, d] = (this.getAttribute("unlock") || "").slice(0, 10).split("-").map(Number);
		return y && m && d ? new Date(y, m - 1, d) : null;
	}

	get locked() {
		let d = this.unlockDate;
		return Boolean(d) && AdventDoor.now() < d;
	}

	get #key() {
		// Opened doors are remembered by default, keyed by `persist` or the unlock date; persist="off" opts out.
		let k = this.getAttribute("persist") || this.getAttribute("unlock") || "";
		return k && k !== "off" ? `advent-door:${k}` : "";
	}

	#css(name, fallback) {
		return parseFloat(getComputedStyle(this).getPropertyValue(name)) || fallback;
	}

	connectedCallback() {
		if (!this.shadowRoot) {
			this.#render();
		}
		// Without JS the contents sit in a closed <details>; the door takes over that job.
		let details = this.querySelector(":scope > details");
		if (details) {
			details.open = true;
			details.querySelector(":scope > summary")?.toggleAttribute("hidden", true);
		}
		if (this.#key) {
			try {
				if (localStorage.getItem(this.#key) === "1" && !this.locked) {
					this.open = true;
				}
			} catch (e) {}
		}
		this.#sync();
	}

	disconnectedCallback() {
		clearTimeout(this.#timer);
	}

	attributeChangedCallback() {
		if (this.shadowRoot) {
			this.#sync();
		}
	}

	async toggle(force = !this.open) {
		if (this.hasAttribute("data-animating")) {
			// Mid-swing: reverse from wherever the door is.
			if (force === this.open || !this.#emit("advent-door-toggle", { open: force }, true)) {
				return false;
			}
			this.#set(force);
			this.#anims.forEach((a) => a.reverse());
			if (!force) {
				// Closed before launch: no confetti.
				for (let { anim, delay } of this.#bits) {
					if ((anim.currentTime ?? 0) < delay) {
						anim.cancel();
					}
				}
			}
			return true;
		}
		if (force && this.locked) {
			this.#rattle();
			this.#emit("advent-door-locked", { unlock: this.unlockDate }, false);
			return false;
		}
		if (force === this.open || !this.#emit("advent-door-toggle", { open: force }, true)) {
			return false;
		}
		// Glow picks up from the peek so it doesn't dip before the flash.
		let peek = parseFloat(getComputedStyle(this.#el.peek).opacity) || 0;
		// Hover lean in degrees, handed to the swing so the door never snaps back.
		let m = new DOMMatrix(getComputedStyle(this.#el.door).transform);
		let lean = (Math.atan2(-m.m13, m.m11) * 180) / Math.PI;
		this.setAttribute("data-animating", "");
		this.#set(force);
		if (force) {
			this.#confetti();
		}
		await this.#play(force, peek, lean);
		this.removeAttribute("data-animating");
		// Hold off the hover peek until the pointer leaves the door it just closed.
		if (!this.open && this.matches(":hover")) {
			this.setAttribute("data-just-closed", "");
			this.addEventListener("pointerleave", () => this.removeAttribute("data-just-closed"), {
				once: true,
			});
		}
		return true;
	}

	#set(open) {
		this.open = open;
		if (this.#key) {
			try {
				localStorage.setItem(this.#key, open ? "1" : "0");
			} catch (e) {}
		}
	}

	#emit(type, detail, cancelable) {
		return this.dispatchEvent(
			new CustomEvent(type, { bubbles: true, composed: true, cancelable, detail }),
		);
	}

	#render() {
		let root = this.attachShadow({ mode: "open" });
		root.innerHTML = `<style>${css}</style>
<span class="glow"></span><span class="peek"></span>
<div hidden><slot name="confetti"></slot></div>
<button part="door" class="door" type="button" aria-controls="c">
<span class="depth"><span class="leaf">
<span part="face" class="face"><slot name="front"></slot><span class="panel"></span><span class="hinge t"></span><span class="hinge b"></span><span part="date" class="date"><span class="mon"></span><span part="number" class="num"></span><span part="status" class="status" hidden>${LOCK}<span></span></span></span><span class="plate">${PLATE}</span><span class="tint"></span></span>
<span part="knob" class="knob"><span class="neck"><i></i><b></b></span><span class="ball">${BALL}</span></span>
<span class="edge"></span>
<span part="back" class="back"></span>
</span></span>
</button>
<div part="contents" class="contents" id="c"><button part="close" class="close" type="button"><slot name="close"><svg viewBox="0 64 384 384" aria-hidden="true"><path fill="currentColor" d="M55.1 73.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L147.2 256 9.9 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192.5 301.3 329.9 438.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.8 256 375.1 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192.5 210.7 55.1 73.4z"/></svg></slot></button><div class="inner"><slot></slot></div><span class="shade"></span></div>
<div class="fx"></div>`;
		for (let k of [
			"date",
			"mon",
			"door",
			"leaf",
			"num",
			"status",
			"contents",
			"inner",
			"shade",
			"glow",
			"peek",
			"tint",
			"turn",
			"fx",
			"ball",
			"close",
			"depth",
			"star",
		]) {
			this.#el[k] = root.querySelector(`.${k}`);
		}
		this.#el.when = this.#el.status.lastElementChild;
		this.#el.door.addEventListener("click", () => this.toggle());
		this.#el.close.addEventListener("click", () => {
			this.#el.door.focus();
			this.toggle(false);
		});
	}

	#sync() {
		let day = this.getAttribute("day") || "";
		let locked = this.locked;
		let date = this.#calendarDate;
		let when = date
			? new Intl.DateTimeFormat(this.closest("[lang]")?.lang || undefined, {
					month: "short",
					day: "numeric",
				}).format(date)
			: "";
		let { num, status, door, contents } = this.#el;

		num.textContent = day;
		this.#el.date.hidden = !day && !locked;
		this.#el.mon.textContent = date
			? new Intl.DateTimeFormat(this.closest("[lang]")?.lang || undefined, {
					month: "short",
				}).format(date)
			: "";
		this.#el.when.textContent = when;
		status.hidden = !locked;
		this.toggleAttribute("data-locked", locked);
		door.setAttribute("aria-expanded", String(this.open));
		door.setAttribute(
			"aria-label",
			[`Door ${day}`.trim(), locked ? `opens ${when}` : ""].filter(Boolean).join(", "),
		);
		door.toggleAttribute("aria-disabled", locked);
		this.#el.close.setAttribute("aria-label", `Close door ${day}`.trim());
		contents.inert = !this.open;

		// Unlock on time if the page stays open.
		clearTimeout(this.#timer);
		if (locked) {
			this.#timer = setTimeout(
				() => this.#sync(),
				Math.min(this.unlockDate - AdventDoor.now() + 50, 2 ** 31 - 1),
			);
		}
	}

	#reduced() {
		return matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	#run(list) {
		let speed = this.#css("--advent-door-speed", 0.85);
		let anims = (this.#anims = list.map(([el, kf, duration, easing = "linear"]) =>
			el.animate(kf, { duration: duration / speed, easing }),
		));
		return Promise.all(anims.map((a) => a.finished)).catch(() => {});
	}

	#play(open, peek = 0, lean = 0) {
		let { leaf, turn, glow, shade, tint, inner, ball } = this.#el;
		// Real depth mid-swing, flattened at rest so the open door matches the frame's height.
		let D = this.#css("--advent-door-depth", 0.45),
			sz = (v) => ({ transform: `scaleZ(${v})` });
		if (this.#reduced()) {
			return Promise.resolve();
		}
		let a = this.#css("--advent-door-angle", -100);
		let ry = (d) => ({ transform: `rotateY(${d}deg)` });
		// Ball faces the viewer as the door turns; a sphere reads round from any angle.
		let z = ball.parentElement.offsetWidth * 0.58;
		let swing = (frames) => [
			[leaf, frames.map(([d, offset, easing]) => ({ ...ry(d), offset, easing }))],
			[
				ball,
				frames.map(([d, offset, easing]) => ({
					transform: `translateZ(${z}px) rotateY(${-d}deg)`,
					offset,
					easing,
				})),
			],
		];
		let o = (v, offset) => ({ opacity: v, offset });

		if (open) {
			// Knob turns, latch pops, door swings with weight and settles.
			return this.#run([
				[
					turn,
					[
						{ transform: "rotate(0)" },
						{ transform: "rotate(-75deg)", offset: 0.14, easing: "ease-out" },
						{ transform: "rotate(-75deg)", offset: 0.3, easing: "cubic-bezier(.5,1.8,.5,1)" },
						{ transform: "rotate(0)", offset: 0.42 },
						{ transform: "rotate(0)" },
					],
					1900,
					"ease-in",
				],
				...swing([
					[0, 0, "linear"],
					// Hold while the knob turns, then one fluid swing that coasts past the stop and eases back.
					[0, 0.04, "cubic-bezier(.2,0,.1,1)"],
					[a - 2, 0.74, "cubic-bezier(.45,0,.55,1)"],
					[a, 1, "linear"],
				]).map((x) => [...x, 1900]),
				[
					this.#el.door,
					[
						{ ...ry(lean), offset: 0 },
						{ ...ry(lean), offset: 0.04, easing: "cubic-bezier(.2,0,.1,1)" },
						{ ...ry(0), offset: 0.74 },
						{ ...ry(0), offset: 1 },
					],
					1900,
				],
				[glow, [o(peek, 0), o(peek, 0.07), o(1, 0.15), o(0, 0.17), o(0, 1)], 1900],
				// Star is on the knob's face; it turns away as the door swings.
				[this.#el.star, [o(1, 0), o(1, 0.2), o(0, 0.35), o(0, 1)], 1900],
				[
					this.#el.depth,
					[
						{ ...sz(D), offset: 0 },
						{ ...sz(D), offset: 0.5 },
						{ ...sz(0.02), offset: 1 },
					],
					1900,
					"ease-in-out",
				],
				[shade, [o(1, 0), o(1, 0.25), o(0, 0.75), o(0, 1)], 1900, "ease-out"],
				[tint, [o(0, 0), o(0, 0.3), o(0.35, 0.8), o(0.35, 1)], 1900],
			]);
		}
		// Swings shut, taps the frame, latch clicks.
		return this.#run([
			...swing([
				[a, 0, "cubic-bezier(.55,0,.85,.35)"],
				[0, 0.72, "ease-out"],
				[-4, 0.84, "ease-in"],
				[0, 1, "linear"],
			]).map((x) => [...x, 620]),
			[
				turn,
				[
					{ transform: "rotate(0)" },
					{ transform: "rotate(0)", offset: 0.72 },
					{ transform: "rotate(-30deg)", offset: 0.8 },
					{ transform: "rotate(0)" },
				],
				620,
				"ease-out",
			],
			[shade, [o(0, 0), o(1, 0.72), o(1, 1)], 620],
			[this.#el.star, [o(0, 0), o(0, 0.5), o(1, 0.8), o(1, 1)], 620],
			[
				this.#el.depth,
				[
					{ ...sz(0.02), offset: 0 },
					{ ...sz(D), offset: 0.4 },
					{ ...sz(D), offset: 1 },
				],
				620,
				"ease-out",
			],
			[tint, [o(0.35, 0), o(0, 0.72), o(0, 1)], 620],
		]);
	}

	// Pieces are clones of `[slot=confetti]` children (e.g. `<wa-icon>`, svg, img); falls back to paper bits.
	#confetti() {
		if (!this.hasAttribute("confetti") || this.#reduced()) {
			return;
		}
		this.#bits = [];
		let n = parseInt(this.getAttribute("confetti"), 10) || 28;
		let colors = (
			this.getAttribute("confetti-colors") || "#ffc94a #146ebe #7b3fd1 #1f7a54 #c81d3a #ffffff"
		).split(/\s+/);
		let src = [...this.querySelectorAll(":scope > [slot=confetti]")].flatMap((el) =>
			el.matches("svg, img") ? [el] : [...el.children],
		);
		let speed = this.#css("--advent-door-speed", 0.85);
		let W = this.clientWidth,
			H = this.clientHeight;
		let rnd = (a, b) => a + Math.random() * (b - a);

		for (let i = 0; i < n; i++) {
			let bit = document.createElement("span");
			bit.className = "bit";
			if (src.length) {
				bit.append(src[i % src.length].cloneNode(true));
			} else {
				let p = document.createElement("i");
				p.className = i % 3 === 0 ? "paper dot" : "paper";
				bit.append(p);
			}
			bit.style.color = colors[i % colors.length];
			bit.style.fontSize = `${rnd(0.8, 1.5).toFixed(2)}em`;
			this.#el.fx.append(bit);

			// Burst from the opening, arc under gravity, flutter, fade.
			let x0 = rnd(0.1, 0.95) * W,
				y0 = rnd(0.15, 0.85) * H;
			let vx = rnd(-0.8, 0.9) * W * 0.85,
				vy = -rnd(0.9, 1.7) * H,
				g = H * 3.4;
			let spin = rnd(-540, 540),
				flip = rnd(360, 1080) * (i % 2 ? 1 : -1);
			let kf = Array.from({ length: 13 }, (_, k) => {
				let t = k / 12;
				return {
					transform: `translate(${(x0 + vx * t).toFixed(1)}px,${(y0 + vy * t + (g * t * t) / 2).toFixed(1)}px) rotate(${(spin * t).toFixed(0)}deg) rotateY(${(flip * t).toFixed(0)}deg) scale(${Math.min(1, t * 6).toFixed(2)})`,
					opacity: t < 0.7 ? 1 : (1 - t) / 0.3,
				};
			});
			// Launches .7s in at default speed, with a little stagger.
			let delay = (595 + rnd(0, 60)) / speed;
			let anim = bit.animate(kf, {
				duration: rnd(1050, 1650) / speed,
				delay,
				easing: "linear",
				fill: "backwards",
			});
			this.#bits.push({ anim, delay });
			anim.finished.then(
				() => bit.remove(),
				() => bit.remove(),
			);
		}
	}

	#rattle() {
		if (this.#reduced()) {
			return;
		}
		let { leaf, turn, status } = this.#el;
		this.#run([
			[
				turn,
				[0, -24, 14, -18, 8, -6, 0].map((d) => ({ transform: `rotate(${d}deg)` })),
				520,
				"ease-in-out",
			],
			[leaf, [0, -2.2, 0, -1.6, 0, -0.6, 0].map((d) => ({ transform: `rotateY(${d}deg)` })), 520],
			[
				status,
				[
					{ transform: "scale(1)" },
					{ transform: "scale(1.12)", offset: 0.3 },
					{ transform: "scale(1)" },
				],
				520,
				"ease-out",
			],
		]);
	}
}

AdventDoor.define();
