# MCCE · یادگیری

Persönliche Lernseite für das 1. Semester MCCE (Cloud Computing Engineering, WS 2026):
Erklärungen auf Persisch, jeder Fachbegriff zusätzlich auf Deutsch und Englisch, Richtig/Falsch-Quiz,
offene Prüfungsfragen und verteiltes Wiederholen (Leitner, 1/3/7/14/30 Tage).

Gebaut mit [Astro Starlight](https://starlight.astro.build) (RTL, Locale `fa`), veröffentlicht über GitHub Pages.

## Lokal starten

```bash
npm ci
npm run dev        # http://localhost:4321 (Suche funktioniert nur nach build/preview)
npm run build      # Content-Lint + Unit-Tests + astro build
npm run preview
```

Node ≥ 22.22 (getestet mit 24). Abhängigkeiten sind exakt gepinnt; Updates bewusst einspielen.

## Eine Lektion hinzufügen

Eine Lektion = zwei Dateien mit derselben ID `<kurs>-<seite>`:

| Datei | Inhalt |
|---|---|
| `src/data/lessons/virt-ilv-03.yaml` | Begriffe (`terms`) und Fragen (`questions`: `tf`, `recall`) |
| `src/content/docs/virt/ilv-03.mdx` | Erklärung mit `<T id="…" />`, `<De>`, `<Explain>`, `<TermTable>`, `<Quiz>` |
| `src/content/docs/virt/ilv-03-folien.mdx` | Folie für Folie: ein `### اسلاید N · Titel` je PDF-Seite (Lint prüft lückenlose Nummerierung) |

Kurs-IDs und Prüfungsdaten stehen in `src/data/courses.ts`, Termine in `src/data/semester.yaml`.
Das Schema in `src/content.config.ts` und `src/lib/lessons.ts` lässt den Build scheitern bei
unbekannten Begriffs-IDs, doppelten IDs, falschen Aussagen ohne Korrektur oder arabischem Yeh/Kaf (U+064A/U+0643) statt persischem ی/ک.

## Urheberrecht

Die Vorlesungsunterlagen (PDF, Folien) gehören den Lehrenden bzw. der Hochschule und liegen **nicht** in diesem
Repository. Lektionen verweisen nur auf Dateiname und Foliennummer und zitieren höchstens kurze Kernsätze.
`scripts/check-text.mjs` bricht den Build ab, sobald eine PDF-, Office- oder Archivdatei eingecheckt wird.

## Fortschritt

Der Lernfortschritt liegt nur im Browser (localStorage, Schlüssel `mcce-study`). Sicherung über
„مرور روزانه → پشتیبان‌گیری“ als JSON-Datei; diese Datei gehört nicht in dieses öffentliche Repository.

## Deployment

`.github/workflows/deploy.yml` baut bei jedem Push auf `main` und veröffentlicht auf GitHub Pages
(`https://<owner>.github.io/<repo>/`). Einmalig: Repository → Settings → Pages → Source: **GitHub Actions**.
