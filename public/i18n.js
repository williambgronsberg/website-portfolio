// Norwegian for the older static pages, which are written in English. Same rule as src/i18n.ts:
// your own choice first, then the first of your browser's languages that the site has.
(function () {
	var lang = null;
	try { lang = localStorage.getItem("lang"); } catch (e) {}
	(navigator.languages || [navigator.language]).forEach(function (l) {
		if (!lang) lang = /^(nb|nn|no)\b/i.test(l) ? "nb" : /^en\b/i.test(l) ? "en" : null;
	});
	if (lang !== "nb") return;
	var NB = {
	 "copied": "kopiert",
	 "Internship Report": "Praksisrapport",
	 "Report focus": "Fokus i rapporten",
	 "Process": "Prosess",
	 "Reflection": "Refleksjon",
	 "Role": "Rolle",
	 "Frontend Intern": "Frontendpraktikant",
	 "Tools": "Verktøy",
	 "Period": "Periode",
	 "Website": "Nettside",
	 "Full report": "Hele rapporten",
	 "Outcome": "Resultat",
	 "Development": "Utvikling",
	 "Project focus": "Fokus i prosjektet",
	 "PHP development": "PHP-utvikling",
	 "GitHub repo": "GitHub-repo",
	 "Live system": "Se systemet",
	 "This report documents my internship project at Edge Branding, where I worked with visual updates on an existing website. The focus of the report is not only the final result, but also the process, decisions, challenges and learning behind the work.": "Denne rapporten dokumenterer praksisprosjektet mitt hos Edge Branding, der jeg jobbet med visuelle oppdateringer på en eksisterende nettside. Rapporten handler ikke bare om sluttresultatet, men også om prosessen, valgene, utfordringene og det jeg lærte av arbeidet.",
	 "The report explains how I approached the task, how I collaborated with designers, how I used AI as a support tool, and what I learned from working inside a real production environment.": "Den forklarer hvordan jeg gikk løs på oppgaven, hvordan jeg samarbeidet med designere, hvordan jeg brukte AI som støtte, og hva jeg lærte av å jobbe i et ekte produksjonsmiljø.",
	 "In the report, I describe how I first analyzed the existing Statamic structure before making changes. I tested the visual updates manually on selected files so I could understand the pattern, then used AI tools to help apply similar changes more efficiently across the website.": "I rapporten beskriver jeg hvordan jeg først analyserte Statamic-strukturen før jeg gjorde endringer. Jeg testet de visuelle oppdateringene for hånd på noen utvalgte filer for å forstå mønsteret, og brukte så AI-verktøy til å gjøre lignende endringer raskere på resten av nettsiden.",
	 "A key part of the report is reflecting on how I worked. I learned that AI can be useful for repetitive tasks, but that I still need to understand the code myself to check quality, avoid mistakes and make sure the result matches the design.": "En viktig del av rapporten er å reflektere over hvordan jeg jobbet. Jeg lærte at AI er nyttig til repeterende oppgaver, men at jeg fortsatt må forstå koden selv for å sjekke kvaliteten, unngå feil og være sikker på at resultatet stemmer med designet.",
	 "The report shows how the project gave me experience with real-world frontend work, communication with designers and maintaining consistency in a larger codebase. The most important outcome was not just the visual update, but the understanding I gained from the process.": "Rapporten viser hvordan prosjektet ga meg erfaring med ekte frontendarbeid, kommunikasjon med designere og det å holde en stor kodebase gjennomført. Det viktigste var ikke bare den visuelle oppdateringen, men forståelsen jeg fikk av prosessen.",
	 "This project is a group assignment where we developed a CRM-system for Frisk AS. The system is made to give the company a clear overview of its customers and the contact persons connected to each customer.": "Dette prosjektet er en gruppeoppgave der vi utviklet et CRM-system for Frisk AS. Systemet skal gi bedriften god oversikt over kundene og kontaktpersonene som hører til hver kunde.",
	 "The goal was to build a functional PHP and MySQL solution with full CRUD functionality, good structure, version control through GitHub, and a finished system published on the IM webhotel.": "Målet var å bygge en fungerende løsning i PHP og MySQL med full CRUD, god struktur, versjonskontroll med GitHub og et ferdig system publisert på webhotellet til IM.",
	 "In this project, we started by creating a requirements specification for the CRM-system. We defined what the system needed to do, including handling customers, contact persons and database operations. The work was divided between the group members so everyone had clear responsibilities during the development process.": "Vi begynte med å lage en kravspesifikasjon for CRM-systemet. Der bestemte vi hva systemet måtte kunne, som å håndtere kunder, kontaktpersoner og databasen. Arbeidet ble fordelt i gruppen, så alle hadde tydelige ansvarsområder underveis.",
	 "The CRM-system was developed in PHP using a local XAMPP-server and a MySQL database. The solution includes CRUD functionality, which means the user can create, read, update and delete customer information. We also used GitHub for version control so the group could collaborate and keep track of changes.": "CRM-systemet ble utviklet i PHP med en lokal XAMPP-server og en MySQL-database. Løsningen har CRUD, som betyr at brukeren kan opprette, lese, oppdatere og slette kundeinformasjon. Vi brukte også GitHub til versjonskontroll, så gruppen kunne samarbeide og holde oversikt over endringene.",
	 "The final result is a CRM-system for Frisk AS where customer information and contact persons can be managed in a structured way. Through the project, I learned more about database design, ER-modelling, PHP, teamwork, GitHub workflow and how to build a system based on a real assignment brief.": "Resultatet er et CRM-system for Frisk AS der kundeinformasjon og kontaktpersoner kan håndteres på en ryddig måte. Gjennom prosjektet lærte jeg mer om databasedesign, ER-modellering, PHP, samarbeid, arbeidsflyt i GitHub og hvordan man bygger et system ut fra et ekte oppdrag."
	};
	document.documentElement.lang = "nb";
	var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), node;
	while ((node = walk.nextNode())) {
		var text = node.data.replace(/\s+/g, " ").trim();
		if (Object.prototype.hasOwnProperty.call(NB, text)) node.data = NB[text];
	}
})();
