/*
 * The help box in the corner: prices, delivery times and a way to write to William.
 * Shared by the app and the static pages (/tjenester/, /services/), like page-transition.js.
 *
 * Without API it only gives the ready answers in facts.json, and says so.
 * With API (the address of the worker in /help) an AI answers, from the same facts.
 */
(function () {
	var API = ""; // e.g. "https://help.<your-name>.workers.dev". See README, "Help box".

	var HERE = new URL(".", document.currentScript.src);
	var KEY = "help-box", MAX = 500;
	var TEXT = {
		en: {
			launch: "Need a website?", title: "Ask about a website", close: "Close",
			hello: "Hi! What do you want to know?",
			ready: "Ready-made answers. William answers the rest by email.",
			ai: "An AI answers, and it can be wrong. William confirms the price. Don’t write anything private.",
			label: "Your question", hint: "Write your question", send: "Send", wait: "Writing…",
			chips: [["price", "What does it cost?"], ["time", "How long does it take?"], ["start", "How do I get started?"]],
			unknown: "I don’t have a ready answer to that. Send the question to William, and he will answer it himself.",
			broken: "The AI isn’t answering right now, so this is a ready-made answer.",
			write: "Write to William", copy: "Copy email", copied: "Copied", app: "Mail app", projects: "See the projects",
			subject: "Question from the website", greeting: "Hi William,\n\n"
		},
		nb: {
			launch: "Trenger du nettside?", title: "Spør om nettside", close: "Lukk",
			hello: "Hei! Hva lurer du på?",
			ready: "Ferdige svar. William svarer på resten på e-post.",
			ai: "En AI svarer, og den kan ta feil. William bekrefter prisen. Ikke skriv noe privat.",
			label: "Spørsmålet ditt", hint: "Skriv spørsmålet ditt", send: "Send", wait: "Skriver …",
			chips: [["price", "Hva koster det?"], ["time", "Hvor lang tid tar det?"], ["start", "Hvordan kommer jeg i gang?"]],
			unknown: "Det har jeg ikke et ferdig svar på. Send spørsmålet til William, så svarer han deg selv.",
			broken: "AI-en svarer ikke akkurat nå, så dette er et ferdig svar.",
			write: "Skriv til William", copy: "Kopier e-post", copied: "Kopiert", app: "E-postapp", projects: "Se prosjektene",
			subject: "Spørsmål fra nettsiden", greeting: "Hei William,\n\n"
		}
	};

	var facts = null, busy = false, turns = [], isOpen = false;
	try {
		var saved = JSON.parse(sessionStorage.getItem(KEY));
		if (saved && Array.isArray(saved.turns)) { turns = saved.turns; isOpen = saved.open === true; }
	} catch (e) {}

	function save() {
		try { sessionStorage.setItem(KEY, JSON.stringify({ turns: turns.slice(-30), open: isOpen })); } catch (e) {}
	}
	function lang() { return /^(nb|nn|no)/i.test(document.documentElement.lang) ? "nb" : "en"; }
	function t(key) { return TEXT[lang()][key]; }

	/** Builds an element. Text is always set as text, never as HTML, also what the AI writes. */
	function el(tag, props, children) {
		var node = document.createElement(tag);
		Object.keys(props || {}).forEach(function (k) {
			if (k === "text") node.textContent = props[k];
			else if (k === "on") node.addEventListener("click", props[k]);
			else node.setAttribute(k, props[k]);
		});
		(children || []).forEach(function (c) { if (c) node.appendChild(c); });
		return node;
	}

	// ===== The box =====
	var launch = el("button", { type: "button", class: "hb-launch", "aria-controls": "help-box", "aria-expanded": "false", on: function () { open(true); } });
	var title = el("h2", { id: "hb-title" });
	var close = el("button", { type: "button", class: "hb-close", on: function () { shut(); } }, [el("span"), el("span")]);
	var log = el("div", { class: "hb-log", role: "log", "aria-live": "polite", tabindex: "0", "aria-labelledby": "hb-title" });
	var input = el("input", { type: "text", id: "hb-input", maxlength: MAX, autocomplete: "off", enterkeyhint: "send" });
	var label = el("label", { for: "hb-input", class: "hb-hidden" });
	var send = el("button", { type: "submit", class: "hb-send" });
	var form = el("form", { class: "hb-form" }, [label, input, send]);
	var note = el("p", { class: "hb-note" });
	var panel = el("section", { id: "help-box", class: "hb-panel", role: "dialog", "aria-labelledby": "hb-title", hidden: "" },
		[el("header", { class: "hb-head" }, [title, close]), log, form, note]);
	var root = el("div", { class: "hb" }, [launch, panel]);

	form.addEventListener("submit", function (e) {
		e.preventDefault();
		var question = input.value.trim();
		if (!question || busy || !facts) return;
		input.value = "";
		ask(question);
	});
	panel.addEventListener("keydown", function (e) {
		if (e.key === "Escape") { e.stopPropagation(); shut(); }
	});

	function open(byUser) {
		isOpen = true;
		panel.hidden = false;
		launch.hidden = true;
		launch.setAttribute("aria-expanded", "true");
		save();
		load();
		// Not on touch: the keyboard would cover the buttons.
		if (byUser) (matchMedia("(hover: hover)").matches ? input : close).focus({ preventScroll: true });
	}
	function shut() {
		isOpen = false;
		panel.hidden = true;
		launch.hidden = false;
		launch.setAttribute("aria-expanded", "false");
		save();
		launch.focus({ preventScroll: true });
	}
	function load() {
		if (facts) return;
		fetch(new URL("facts.json", HERE)).then(function (r) {
			if (!r.ok) throw new Error(r.status);
			return r.json();
		}).then(function (f) { facts = f; draw(); }, function () {});
	}

	// ===== Answers =====
	/** The ready answer to a question: a service, a topic, or nothing. */
	function find(question) {
		var hit = function (x) { return new RegExp(x.match, "i").test(question); };
		var service = facts.services.find(hit);
		var topic = facts.topics.find(hit);
		// "How do I get started with a website?" is about starting, "What does a website cost?" about the website.
		if (topic && (topic.id === "start" || topic.id === "contact" || topic.id === "work")) return { topic: topic.id };
		return service ? { service: service.id } : topic ? { topic: topic.id } : { unknown: true };
	}
	function add(turn) { turns.push(turn); save(); draw(); }

	function ask(question, ready) {
		add({ me: true, text: question });
		if (ready || !API) return add(ready || find(question));
		busy = true;
		draw();
		askAi().then(function (text) { return { text: text }; }, function () {
			var answer = find(question);
			if (!answer.unknown) answer.broken = true;
			return answer;
		}).then(function (answer) { busy = false; add(answer); });
	}
	function askAi() {
		var stop = new AbortController();
		var timer = setTimeout(function () { stop.abort(); }, 20000);
		return fetch(API, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			signal: stop.signal,
			body: JSON.stringify({
				lang: lang(),
				messages: turns.slice(-8).map(function (x) { return { role: x.me ? "user" : "assistant", content: plain(x) }; })
			})
		}).then(function (r) {
			if (!r.ok) throw new Error(r.status);
			return r.json();
		}).then(function (d) {
			if (!d || typeof d.answer !== "string" || !d.answer.trim()) throw new Error("empty");
			return d.answer.trim();
		}).finally(function () { clearTimeout(timer); });
	}
	function byId(list, id) { return list.find(function (x) { return x.id === id; }); }
	/** An answer as plain text, so the AI knows what was said before. */
	function plain(turn) {
		if (turn.text) return turn.text;
		if (turn.service) { var s = byId(facts.services, turn.service)[lang()]; return s.name + ": " + s.price + ", " + s.note; }
		return turn.topic ? byId(facts.topics, turn.topic)[lang()] : t("unknown");
	}

	// ===== Drawing =====
	/** The last thing the visitor asked, which goes into the email. */
	function lastQuestion() {
		var mine = turns.filter(function (x) { return x.me && !x.chip; });
		return mine.length ? mine[mine.length - 1].text : "";
	}
	function writeButtons() {
		var q = lastQuestion();
		var subject = encodeURIComponent(t("subject")), body = encodeURIComponent(t("greeting") + q);
		var copy = el("button", { type: "button", text: t("copy"), on: function () {
			var done = function () { copy.textContent = t("copied"); };
			var show = function () { copy.textContent = facts.email; };
			try { navigator.clipboard.writeText(facts.email).then(done, show); } catch (e) { show(); }
		} });
		return el("div", { class: "hb-actions" }, [
			el("a", { href: "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(facts.email) + "&su=" + subject + "&body=" + body, target: "_blank", rel: "noopener", text: "Gmail" }),
			el("a", { href: "mailto:" + facts.email + "?subject=" + subject + "&body=" + body, text: t("app") }),
			copy
		]);
	}
	function priceList() {
		return el("ul", { class: "hb-prices" }, facts.services.slice().reverse().map(function (s) {
			var x = s[lang()];
			return el("li", {}, [el("button", { type: "button", on: function () { choose(x.name, { service: s.id }); } }, [
				el("span", { text: x.name }), el("b", { text: x.price }), el("small", { text: x.note })
			])]);
		}));
	}
	function choose(text, answer) {
		if (busy) return;
		turns.push({ me: true, chip: true, text: text });
		add(answer);
	}
	function writeLink(turn) {
		return el("button", { type: "button", class: "hb-write", text: t("write"), on: function () { turn.writing = true; save(); draw(); } });
	}
	function drawTurn(turn, last) {
		if (turn.me) return el("p", { class: "hb-me", text: turn.text });
		var parts = [];
		if (turn.broken) parts.push(el("p", { class: "hb-small", text: t("broken") }));
		var topic = turn.topic && byId(facts.topics, turn.topic);
		if (turn.service) {
			var s = byId(facts.services, turn.service)[lang()];
			parts.push(el("h3", { text: s.name }), el("p", { class: "hb-price", text: s.price }), el("p", { class: "hb-small", text: s.note }),
				el("p", { text: s.about }), el("ul", { class: "hb-included" }, s.includes.map(function (i) { return el("li", { text: i }); })));
		} else {
			parts.push(el("p", { text: plain(turn) }));
		}
		if (topic && topic.list) parts.push(priceList());
		if (topic && topic.link) parts.push(el("div", { class: "hb-actions" }, [el("a", { href: new URL("../" + topic.link, HERE).pathname, text: t("projects") })]));
		if (turn.writing || turn.unknown || (topic && topic.write)) parts.push(writeButtons());
		else if (last && !(topic && topic.list)) parts.push(writeLink(turn));
		return el("div", { class: "hb-answer" }, parts);
	}
	function draw() {
		launch.textContent = t("launch");
		title.textContent = t("title");
		close.setAttribute("aria-label", t("close"));
		label.textContent = t("label");
		input.placeholder = t("hint");
		send.textContent = t("send");
		send.disabled = busy;
		note.textContent = t(API ? "ai" : "ready");
		if (!facts) return;

		// Only what is new is added, so a screen reader reads just the new answer.
		var key = lang(), keep = log.dataset.lang === key ? +log.dataset.count || 0 : 0;
		log.querySelectorAll(".hb-chips, .hb-wait").forEach(function (x) { x.remove(); });
		if (!keep) log.replaceChildren(el("p", { class: "hb-answer", text: t("hello") }));
		var from = Math.max(0, keep - 1); // The last one again: its "write" button may have changed.
		while (log.children.length > from + 1) log.lastChild.remove();
		turns.slice(from).forEach(function (turn, i) { log.appendChild(drawTurn(turn, from + i === turns.length - 1)); });
		log.dataset.lang = key;
		log.dataset.count = turns.length;
		if (busy) log.appendChild(el("p", { class: "hb-wait", text: t("wait") }));
		if (!turns.length) log.appendChild(el("div", { class: "hb-chips" }, t("chips").map(function (c) {
			return el("button", { type: "button", text: c[1], on: function () { choose(c[1], { topic: c[0] }); } });
		})));

		// Show the newest question at the top, so a long answer is read from its start.
		var mine = log.querySelectorAll(".hb-me");
		if (mine.length) log.scrollTop = mine[mine.length - 1].offsetTop - log.offsetTop - 16;
	}

	// The footer has its own contact button, and links where this one sits. So it steps aside there.
	var waiting = false;
	function place() {
		if (waiting) return;
		waiting = true;
		requestAnimationFrame(function () {
			waiting = false;
			var footer = document.querySelector(".site-footer");
			launch.classList.toggle("hb-away", !!footer && footer.getBoundingClientRect().top < innerHeight / 2);
		});
	}

	function start() {
		document.body.appendChild(root);
		addEventListener("scroll", place, { passive: true });
		addEventListener("resize", place);
		draw();
		if (isOpen) open(false);
		// The app switches language without loading the page again.
		new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
	}
	if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
