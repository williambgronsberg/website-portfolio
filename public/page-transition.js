// Picks the direction of the page transition (page-transition.css). Loaded in the head of every page,
// because "pagereveal" fires before the first paint. src/router.ts uses the same function inside the app.
(function () {
	var root = document.documentElement;
	// This file sits at the site root: "/" on prod, "/website-portfolio-dev/" on dev.
	var base = new URL(".", document.currentScript.src).pathname;

	// Home is 0, the lists and services are 1, a single project or article is 2.
	function depth(path) {
		if (path.indexOf(base) === 0) path = path.slice(base.length);
		path = path.replace(/^\/|(index)?\.html$|\/+$/g, "").replace(/\/index$/, "");
		if (!path || path === "index") return 0;
		return /^(p|project-side-edge)(\/(?!projects$)|$)/.test(path) ? 2 : 1;
	}

	window.setNavDirection = function (from, to) {
		root.dataset.nav = depth(to) < depth(from) ? "back" : "forward";
	};

	addEventListener("pagereveal", function (e) {
		if (!e.viewTransition) return;
		root.removeAttribute("data-shared");
		// The intro is its own entrance: don't run both.
		if (root.classList.contains("pl-loading")) return e.viewTransition.skipTransition();
		var a = window.navigation && navigation.activation;
		var from = (a && a.from && a.from.url) || document.referrer;
		if (from) window.setNavDirection(new URL(from).pathname, location.pathname);
	});
})();
