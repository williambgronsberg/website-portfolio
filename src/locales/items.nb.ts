/**
 * Norwegian texts of the built-in items (src/seed/seed.ts), by slug. Used only while the English text
 * is the same as the built-in one. Items you write yourself get theirs in /admin.
 */
interface BuiltIn {
  title: string;
  summary: string;
  caption?: string;
  lead?: string[];
  body?: string;
  keyPoints?: string[];
}

export const itemsNb: Record<string, BuiltIn> = {
  "praksisrapport": {
    "title": "Praksisrapport",
    "summary": "En rapport om praksistiden min hos Edge Branding, med frontend, teknologi og arbeid støttet av AI."
  },
  "synapse": {
    "title": "Synapse",
    "summary": "Et rent konseptprosjekt om visuell stil, layout og det å vise fram en idé med et gjennomført grensesnitt."
  },
  "nerdy-cmd": {
    "title": "Nerdy-cmd",
    "summary": "En portefølje inspirert av terminalen, der du utforsker prosjektene med enkle kommandoer."
  },
  "frisk-as": {
    "title": "Frisk AS",
    "summary": "Et gruppeprosjekt med vekt på design, struktur og funksjonalitet."
  },
  "desktop-view": {
    "title": "Skrivebordsvisning",
    "summary": "En ren presentasjon på skrivebord som viser layout, luft og oppbygningen av systemet."
  },
  "mobile-view": {
    "title": "Mobilvisning",
    "summary": "Et mobilgrensesnitt med vekt på brukervennlighet og responsiv layout."
  },
  "detail-view": {
    "title": "Detaljvisning",
    "summary": "Nærbilder som løfter fram små detaljer og interaksjoner i grensesnittet."
  },
  "report-layout": {
    "title": "Rapportlayout",
    "summary": "Et strukturert rapportoppsett som viser typografi, hierarki og ren komposisjon."
  },
  "morning-brief": {
    "title": "Morning Brief",
    "summary": "Innboksen og Teams, gjort om til en kort presentasjon i Wrapped-stil hver morgen. Den leser bare, og er laget av en AI-agent.",
    "caption": "AI-snack · Daglig",
    "lead": [
      "Hver morgen leser en AI-agent nye e-poster og Teams-meldinger, finner ut hva som faktisk trenger meg, og lager en kort presentasjon jeg klikker gjennom til kaffen.",
      "Den bare leser. Den svarer aldri, markerer ingenting som lest og endrer ingenting. Demoen under bruker oppdiktede data, så du kan prøve det ekte formatet."
    ],
    "body": "## Slik fungerer det\n\nAgenten går gjennom fire steg. Først henter den alt nytt siden sist fra Outlook og Teams, med en kobling som bare kan lese. Så legger den hver sak i en av to bunker: trenger oppmerksomhet (noen venter på meg, noe har frist i dag, eller det blir vanskeligere å gjøre om senere) og løst (tråder noen andre har lukket). Alt annet droppes.\n\nSå skriver den lysbildene: en forside med ukedagen, hvor mange ting som trenger meg, ett lysbilde per sak med hvem som spurte, hvor og hvorfor det betyr noe i dag, deretter det som er løst, hvilke kilder som virket, og en avslutning. Til slutt lagrer den filen og åpner den i nettleseren.\n\n> Hvis ingenting trenger meg, får jeg ett rolig lysbilde: «Nothing needs you this morning.»\n\n## Sett den opp selv\n\n### 1. Lag en mappe\n\nLag en mappe som heter Morning Brief og legg malen i den som morning-brief.html. Bruk «Last ned malen» over. Agenten beholder utseendet, skriftene og overgangen, og bytter bare ut lysbildene hver dag.\n\n### 2. Koble til Outlook og Teams\n\nÅpne GitHub Copilot-appen og legg til Microsoft Work IQ som MCP-kobling, og logg inn med jobbkontoen din. IT-avdelingen må kanskje godkjenne den først. Prompten ber bare om lesetilgang.\n\n### 3. Lim inn prompten\n\nKopier prompten nederst på siden inn i Copilot. Bytt ut mappestien med din egen, kjør den én gang og sjekk at briefen åpner seg.\n\n### 4. Kjør den hver morgen\n\nKjør den samme prompten hver morgen, eller sett den på en fast tid. Den husker når den kjørte sist i last-run.txt, så hver brief dekker bare det som er nytt.\n\n### Hold den privat\n\nDen ekte briefen inneholder e-post og meldinger. Ha den på din egen maskin og publiser den aldri. Den på denne siden er bare eksempeldata."
  },
  "edge-internship-report": {
    "title": "Praksisrapport fra Edge",
    "summary": "En artikkel med refleksjon og dokumentasjon om praksis, frontend og arbeid støttet av AI.",
    "caption": "Praksisrapport",
    "lead": [],
    "body": "Denne rapporten dokumenterer praksisprosjektet mitt hos Edge Branding, der jeg jobbet med visuelle oppdateringer på en eksisterende nettside. Rapporten handler ikke bare om sluttresultatet, men også om prosessen, valgene, utfordringene og det jeg lærte av arbeidet.\n\nDen forklarer hvordan jeg gikk løs på oppgaven, hvordan jeg samarbeidet med designere, hvordan jeg brukte AI som støtte, og hva jeg lærte av å jobbe i et ekte produksjonsmiljø.\n\n## Prosess\n\nI rapporten beskriver jeg hvordan jeg først analyserte Statamic-strukturen før jeg gjorde endringer. Jeg testet de visuelle oppdateringene for hånd på noen utvalgte filer for å forstå mønsteret, og brukte så AI-verktøy til å gjøre lignende endringer raskere på resten av nettsiden.\n\n## Refleksjon\n\nEn viktig del av rapporten er å reflektere over hvordan jeg jobbet. Jeg lærte at AI er nyttig til repeterende oppgaver, men at jeg fortsatt må forstå koden selv for å sjekke kvaliteten, unngå feil og være sikker på at resultatet stemmer med designet.\n\n## Resultat\n\nRapporten viser hvordan prosjektet ga meg erfaring med ekte frontendarbeid, kommunikasjon med designere og det å holde en stor kodebase gjennomført. Det viktigste var ikke bare den visuelle oppdateringen, men forståelsen jeg fikk av prosessen."
  },
  "the-brain-that-builds-itself": {
    "title": "Hjernen som bygger seg selv",
    "summary": "En artikkel om hjernen, hvordan synapser fungerer, og arbeidet mitt med å bygge et AI-produkt med menneskehjernen som forbilde."
  },
  "ai-and-sustainability": {
    "title": "Kunstig intelligens og bærekraft",
    "summary": "En artikkel om hvordan AI fungerer, hvorfor den bruker så mye strøm, og hvordan jeg mener modellene kan klare seg med mindre vann og bli mer bærekraftige."
  },
  "rewind": {
    "title": "Hver linje i porteføljene mine",
    "summary": "Dra deg gjennom alle porteføljene jeg har laget siden 2024 og se koden bli skrevet, linje for linje.",
    "caption": "Interaktiv artikkel",
    "keyPoints": [
      "William har laget seks porteføljer siden 2024, og du kan dra deg gjennom alle på én tidslinje.",
      "Det er 17 609 linjer kode til sammen, og 9 313 av dem er fortsatt i bruk.",
      "Du ser også det som ikke varte, som et ASCII-portrett som ble fjernet etter 12 minutter."
    ],
    "lead": [
      "Jeg har laget seks porteføljer siden 2024. Her er alle på én tidslinje.",
      "Trykk på spill av for å se hvordan hver av dem så ut, eller åpne koden for å se hver linje bli skrevet."
    ],
    "body": "## Slik leser du den\n\nTrykk på spill av for en kort visning av alle versjonene. Trykk på «Se koden» for å gå dypere: der drar du i tidslinjen, og hvert lille merke er en kodelinje. Gult blir skrevet, rødt blir slettet. Koden vises ved siden av hvordan siden så ut akkurat da, og datoen ved hver linje er dagen den ble skrevet. Klikk på en linje for å hoppe til da det skjedde.\n\n## Seks porteføljer\n\nDen første var et skoleprosjekt med bilder fra Heistad. Så kom mitt første eget design, et utkast med bare navnet mitt, og nerdy-cmd, en portefølje du bruker ved å skrive kommandoer.\n\nVersjon 2.0 varte fra januar til august 2026. Da jeg begynte på nytt, forsvant mer enn 3 200 linjer på én gang. Den siste er siden du er på nå.\n\n## Det som ikke ble værende\n\nDen 14. desember la jeg ansiktet mitt bak tittelen i ASCII. Jeg fjernet det 12 minutter senere. Dagen etter kom en strikket julegenser, også i ren tekst, og den var borte før neste ettermiddag.\n\nEn ferdig nettside viser aldri noe av det.\n\n## Slik fungerer det\n\nDet går tregt å spille av endringer én for én, særlig baklengs. Derfor er hver linje lagret én gang, med øyeblikket den ble skrevet og øyeblikket den ble slettet. For å vise et tidspunkt spør siden bare hvilke linjer som levde akkurat da. Det er derfor du kan dra begge veier uten å vente.\n\nDet er 17 609 linjer til sammen, og 9 313 av dem er fortsatt i bruk.\n\n## Hva som er ekte og ikke\n\nKoden, datoene og endringene kommer fra Git. De to eldste porteføljene har bare et årstall. Git lagrer ikke rekkefølgen jeg skrev ting i, så inne i hver endring har jeg gjenskapt den slik jeg pleier å jobbe: toppen først, så nedover siden."
  },
  "how-my-cms-works": {
    "title": "Slik fungerer CMS-et bak denne siden",
    "summary": "Jeg har bygget mitt eget publiseringssystem til porteføljen. Her er det som skjer fra jeg trykker på Publish til du ser det.",
    "caption": "Bak nettsiden",
    "keyPoints": [
      "Porteføljen går på et CMS William har bygget selv, uten en server å passe på og uten månedlige kostnader utenom domenet.",
      "Prosjekter, artikler og AI-snacks er samme type element, så ett skjema og én liste tar seg av alt.",
      "Databasen holder utkastene private, så de blir aldri sendt til besøkende."
    ],
    "lead": [
      "Alt du leser på denne siden går gjennom et lite CMS jeg har laget selv.",
      "Slik fungerer det, fra knappen jeg trykker på til siden du ser."
    ],
    "body": "## Den korte omvisningen\n\nFør var hvert kort på porteføljen skrevet rett inn i HTML-en. Hvis jeg ville rette en skrivefeil, måtte jeg åpne koden, endre den og legge ut hele siden på nytt.\n\nDen 24. november 2026 byttet jeg det ut med mitt eget CMS. Det ligger på /admin på samme side. Jeg logger inn, skriver, trykker på Publish, og endringen er på siden med en gang. Ingen ny utrulling, ingen kode.\n\nDet koster 0 kroner i måneden å drive, utenom domenet. Det er ingen server jeg må passe på. Selve siden er statiske filer på GitHub Pages, og innholdet ligger i en Firebase-database på gratisplanen.\n\n## Alt er et element\n\nDet viktigste valget er også det kjedeligste. CMS-et kjenner bare til én ting, og jeg kaller det et element.\n\nEt prosjekt er et element. En artikkel er et element. AI-snacks og mockups er elementer de også. Alle har de samme 23 feltene, som tittel, slug, korttekst, bilde, tagger og status. Ett felt som heter kind sier hvilken del av siden det hører til.\n\nDet betyr at jeg bare måtte bygge ett skjema, én liste og én detaljside. Da jeg la til AI-snacks senere, trengte jeg ikke et nytt system. Jeg la til en ny type og et par ekstra felter.\n\nGamle elementer går heller ikke i stykker når jeg legger til et felt. Feltene som mangler, fylles med tomme verdier når elementet leses. Så en artikkel fra før en funksjon fantes, åpner seg som vanlig.\n\n### Sluggen er ID-en\n\nHvert element har en slug, som er den siste delen av adressen. Denne artikkelen er /p/how-my-cms-works. Sluggen lages av tittelen mens jeg skriver, og æ, ø og å blir til ae, o og a.\n\nSluggen er også ID-en til dokumentet i databasen. Så to elementer kan aldri få samme adresse, fordi databasen ikke kan ha to dokumenter med samme ID. Velger jeg en som er tatt, får jeg en feilmelding i stedet for å skrive over noe.\n\nHvis jeg endrer sluggen på noe som finnes, skriver CMS-et det nye dokumentet og sletter det gamle i samme operasjon. Enten skjer begge deler, eller ingen av dem.\n\n## Dette skjer når jeg trykker på Publish\n\n### 1. Skjemaet ryddes\n\nSkjemaet sjekker at det finnes en tittel og en slug, og at hver farge i paletten er en ekte hex-kode. Det fjerner også tomme rader, ekstra mellomrom og lenker uten adresse.\n\nSkjemaet jobber på en kopi. Trykker jeg på Cancel, er originalen urørt.\n\n### 2. Artikler får en kortversjon\n\nEr det en artikkel uten kortversjon, skriver CMS-et en med AI-en som er bygget inn i Chrome. Den kjører på min egen maskin. Så stopper det, så jeg kan lese den før jeg trykker på Publish igjen. AI kan ta feil, så jeg vil se den før du gjør det. I en annen nettleser skriver jeg den selv, eller lar være.\n\n### 3. Det lagres\n\nElementet skrives til Firestore, som er databasen til Firebase, med status publisert. Lagre som utkast gjør nøyaktig det samme, bare med en annen status.\n\n### 4. Alle ser det\n\nForsiden henter ikke innholdet én gang og stopper der. Den holder en åpen forbindelse til databasen, så hvis du har siden min oppe når jeg publiserer noe, dukker det nye kortet opp uten at du laster siden på nytt.\n\n## Utkast er helt skjult\n\nDet hadde vært lett å laste inn alt og bare skjule utkastene i designet. Men da kunne alle som åpner utviklerverktøyene lese dem.\n\nDerfor ligger regelen i selve databasen. Er du ikke admin, gir Firestore deg bare elementer som er publisert. Et utkast er ikke skjult på siden, det blir aldri sendt til deg.\n\n> Designet kan skjule ting, men bare databasen kan beskytte dem.\n\nDet samme gjelder skriving. Adminsiden sjekker om du er admin før den åpner seg, men det er bare for å være høflig. Kom noen seg forbi, ville databasen fortsatt sagt nei til hver endring.\n\n### Hvem er admin\n\nJeg kan logge inn med Google eller med e-post og passord. Det holder ikke å kunne logge inn. Brukeren må også ha et dokument i en liste som heter admins.\n\nDen listen kan ikke endres fra nettsiden i det hele tatt, ikke engang av meg. Jeg må legge til folk for hånd i Firebase-konsollen. Så det finnes ingen knapp å angripe.\n\nFirebase-nøklene er synlige i koden til siden, og det er helt greit. De sier bare hvilket prosjekt den skal snakke med. Reglene bestemmer hva du får lov til der.\n\n## Småting som gjør det godt å bruke\n\nListen har knapper for det jeg gjør mest. Jeg kan flytte et element opp eller ned, skjule det fra forsiden, publisere det, ta det ned eller forhåndsvise det uten å åpne skjemaet.\n\nUtkast har samme side som publiserte elementer, med et lite merke som sier at bare jeg kan se det. Så jeg kan lese en artikkel slik du kommer til å lese den, før du kan.\n\nElementene er nummerert 10, 20, 30 og så videre. Når jeg flytter noe, får hele delen nye nummer på én gang.\n\nBilder kan være en fil i prosjektet eller hvilken som helst lenke. Kobler jeg til en gratis Cloudinary-konto, kan jeg også laste opp rett fra skjemaet, opptil 50 MB per fil.\n\n## Google må også kunne lese den\n\nSiden er bygget med Vue, og det betyr at den settes sammen i nettleseren din. Ikke alle roboter venter på det. Forhåndsvisninger av lenker i chatteapper kjører ofte ikke koden i det hele tatt.\n\nSå hver gang siden bygges, henter et skript alle publiserte elementer og skriver en ekte HTML-fil for hvert av dem, med egen tittel, beskrivelse og bilde. Det oppdaterer også nettstedskartet.\n\nDette er det eneste som ikke skjer med en gang. En ny artikkel virker for besøkende med det samme, men den får først sin egen forhåndsvisning neste gang jeg slipper en ny versjon av siden.\n\nSvarer ikke databasen under byggingen, hopper skriptet over de sidene og fortsetter. Sidene virker fortsatt, de mangler bare forhåndsvisning til neste gang.\n\n## Claude kan skrive utkast, men ikke publisere\n\nJeg har også laget en liten server som lar Claude jobbe med CMS-et. Den kan liste opp, lese, lage og redigere utkast, både artikler og prosjekter.\n\nDen har ikke noe verktøy for å publisere eller slette. Den nekter også å redigere noe som allerede er publisert. Den sjekker statusen og lagrer i samme operasjon, så den kan ikke endre en artikkel jeg publiserer akkurat i det øyeblikket.\n\nDen logger inn med sin egen bruker. Vil jeg ha den bort, sletter jeg ett dokument, og så er den låst ute.\n\n## To kopier av alt\n\nJeg har en utviklingsside og en ekte side, og de bruker to forskjellige databaser. Jeg kan publisere tull på utviklingssiden, slette ting og ødelegge, uten at noen ser det.\n\nKoden går til utviklingssiden hver gang jeg sender noe til main-grenen. Den ekte siden endrer seg bare når jeg slipper en ny versjon.\n\nEr det ingen database koblet til, virker siden likevel. Da viser den et sett med startinnhold som ligger i koden. Det er også slik denne artikkelen kom inn i CMS-et: den ble importert derfra som et utkast.\n\n## Det den ikke kan\n\nDet er laget for én person, så det er noen ting det ikke har.\n\nDet finnes ingen versjonshistorikk. Lagrer jeg over noe, er den gamle teksten borte. Sletting spør meg først, men kan ikke angres.\n\nTekstfeltet kjenner bare overskrifter, avsnitt og sitater. Det er ingen bilder midt i teksten, ingen fet skrift og ingen lenker. Det er litt begrensende, men det betyr også at ingenting jeg limer inn kan ødelegge designet.\n\nOg gratisplanen har en grense på 50 000 lesinger om dagen. Skulle jeg nå den, slutter innholdet å laste til neste dag, men jeg får ingen regning.\n\n## Hvorfor ikke bare bruke WordPress\n\nEt vanlig CMS må passe for alle, så det kommer med brukere, utvidelser, temaer og en server som må oppdateres. Siden min har én forfatter og fire typer innhold.\n\nDa jeg så på hva jeg egentlig trengte, var det et skjema, en liste, en database og en god lås på døra. Så det var det jeg bygget."
  }
};

/** Labels and short words on the cards: "Tools", "Year", tags and link texts. */
export const wordsNb: Record<string, string> = {
  "Type": "Type",
  "Tools": "Verktøy",
  "Year": "År",
  "Category": "Kategori",
  "Focus": "Fokus",
  "Internship": "Praksis",
  "Concept": "Konsept",
  "Web Experience": "Nettopplevelse",
  "Web App": "Webapp",
  "Desktop": "Skrivebord",
  "Mobile": "Mobil",
  "Details": "Detaljer",
  "Code": "Kode",
  "History": "Historie",
  "AI snack": "AI-snack",
  "Ai Reserch": "AI-forskning",
  "Ai": "AI",
  "Internship Report": "Praksisrapport",
  "Download the template": "Last ned malen",
  "Website": "Nettside",
  "Full report": "Hele rapporten",
  "Live site": "Se nettsiden",
  "web": "web",
  "code": "kode",
  "school": "skole",
  "internship": "praksis"
};
