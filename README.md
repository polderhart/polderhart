# 't Polderhart — technische overdrachtsdocumentatie

Documentatie voor een developer die deze repository, hosting en CMS-integratie overneemt. Schoolpersoneel beheert content via Decap CMS en krijgt een **aparte** gebruikershandleiding; zij werken niet in GitHub.

Toegangsgegevens (Netlify, GitHub, Identity, DNS, enz.) worden **afzonderlijk** overgedragen en horen **niet** in Git. Toekomstig technisch onderhoud ligt bij de nieuwe beheerder/developer.

---

## Inhoudsopgave

1. [Projectoverzicht](#1-projectoverzicht)
2. [Architectuur](#2-architectuur)
3. [Lokaal ontwikkelen](#3-lokaal-ontwikkelen)
4. [Repositorystructuur](#4-repositorystructuur)
5. [Content, loaders en CMS-koppeling](#5-content-loaders-en-cms-koppeling)
6. [Decap CMS — functionaliteit en werking](#6-decap-cms--functionaliteit-en-werking)
7. [Authenticatie en externe diensten](#7-authenticatie-en-externe-diensten)
8. [Git, main en Netlify-deploy](#8-git-main-en-netlify-deploy)
9. [Uitbreiden](#9-uitbreiden)
10. [Bekende beperkingen](#10-bekende-beperkingen)
11. [Niet wijzigen zonder plan](#11-niet-wijzigen-zonder-plan)
12. [Troubleshooting](#12-troubleshooting)
13. [Niet verifieerbaar vanuit de codebase](#13-niet-verifieerbaar-vanuit-de-codebase)

---

## 1. Projectoverzicht

Statische schoolwebsite voor GBS 't Polderhart (Zuienkerke). HTML/CSS/JS zonder npm-build. Content in JSON onder `content/`, beheerd via Decap CMS (`/admin/`) met Netlify Identity + Git Gateway. Productiebranche: `main`.

| Onderdeel | Technologie |
| --- | --- |
| Site | Statische HTML, CSS, vanilla JS |
| Hosting | Netlify (`netlify.toml`: `publish = "/"`, `NODE_VERSION = "20"`) |
| CMS | Decap CMS `^3.0.0` (CDN unpkg) |
| Auth CMS | Netlify Identity widget (alleen in `admin/index.html`) |
| Git via CMS | Git Gateway → commits op `main` |
| Repo | https://github.com/polderhart/polderhart |
| Geen | `package.json` / npm-dependencies voor de site |

**Domein:** in overdracht/credentials vaak `https://www.gemeenteschoolzuienkerke.be/` (CMS: `…/admin/`). Het productiedomein staat **niet** in tracked siteconfig; verifieer www vs. apex in DNS/credentials.

**Verantwoordelijkheid:** technisch onderhoud (code, Netlify, Identity, Git, DNS-afstemming met registrar) = nieuwe developer/beheerder. Inhoudelijke CMS-edits = school (aparte handleiding).

---

## 2. Architectuur

```text
Browser
  ├── *.html
  ├── css/main.css  → @import lagen
  ├── js/*.js       → fetch /content/**/*.json
  └── assets/**

/admin/
  ├── Decap (config.yml) + preview.js + affiche-* scripts
  └── Identity widget
        → Git Gateway → GitHub main → Netlify publish
```

Op Netlify worden veel `<img>`-URLs herschreven naar `/.netlify/images?url=…` (zie `content-loader.js`, `team-loader.js`, `app.js`). Exact Image-CDN-gedrag hangt van het Netlify-plan af (*niet volledig uit de repo te bewijzen*).

---

## 3. Lokaal ontwikkelen

Vereisten: Git, browser, Python 3 (of andere static file server). Geen `npm install`.

```bash
git clone https://github.com/polderhart/polderhart.git
cd polderhart
git checkout main
git pull origin main
python3 -m http.server 8765 --bind 127.0.0.1
```

- Site: http://127.0.0.1:8765/
- Admin-bestanden: http://127.0.0.1:8765/admin/

In `admin/config.yml` staat **geen** `local_backend`. Lokaal `/admin/` is vooral inspectie; inloggen/publiceren vereist de live Identity + Git Gateway-stack. Content previewen: JSON onder `content/` wijzigen + HTML via de lokale server.

Stop: Ctrl+C.

---

## 4. Repositorystructuur

| Pad | Rol |
| --- | --- |
| `*.html` | Publieke pagina’s (nav/footer/layout grotendeels hardcoded) |
| `css/` | ITCSS-achtig; entry `css/main.css` |
| `js/app.js` | Mobiel menu, scroll-nav, reduced-motion hero-video, image-helpers |
| `js/content-loader.js` | Pagina-JSON + `school-info` → `data-cms-*` |
| `js/team-loader.js` | `content/team.json` + groepsfoto |
| `js/agenda-loader.js` | `content/agenda/events.json` (schooljaar → maand) |
| `js/documenten-loader.js` | `content/documenten.json` |
| `js/affiche-popup.js` | Homepage-pop-up; PDF.js voor PDF-poster |
| `content/pages/*.json` | Pagina-content |
| `content/team.json` | Teamleden (bron voor live site) |
| `content/team/*.json`, `content/team-manifest.json` | Legacy; loader gebruikt ze niet |
| `content/agenda/events.json` | Agenda + affiche/pop-upvelden |
| `content/documenten.json` | Downloads |
| `content/settings/` | `school-info.json`, `team-photo.json` |
| `assets/pictures/` | Globale CMS-media |
| `assets/affiches/` | Agenda-affiches |
| `assets/docu/` | o.a. schoolbus-routes; sommige document-PDF’s |
| `assets/team/` | Legacy/bestaande teampaden in content |
| `assets/fonts/`, `assets/video/` | Fonts (o.a. “TRIAL” in namen), video |
| `admin/config.yml` | Decap-collecties |
| `admin/index.html` | CMS-shell |
| `admin/preview.js` | Previewtemplate `team` (mogelijk onbetrouwbaar t.o.v. `members`-lijst) |
| `admin/affiche-popup-guard.js` | preSave: max. één pop-up; vult lege van/tot |
| `admin/affiche-popup-fields.js` | UI: verberg pop-updatums als toggle uit |
| `netlify.toml` | Publish + redirects |
| `.gitignore` | o.a. `.env*`, `.netlify`, `credentials.local.md` |

`content/agenda/assets/` kan in de tree voorkomen; dat is geen canonieke CMS-doelmap.

### CSS-lagen (`css/main.css`)

1. `00-settings/tokens.css`  
2. `10-base/` — reset, typography, links, helpers  
3. `20-layout/` — container, nav, footer  
4. `30-components/` — button, card, features, team, agenda, enrollment, values, schedule, film  
5. `40-sections/` — hero, hero-page  

Cache-bust aanwezig o.a.:

- `@import url('30-components/agenda.css?v=poster3');`
- `index.html` → `js/affiche-popup.js?v=poster3`

Na structurele wijzigingen: query ophogen of verwijderen.

---

## 5. Content, loaders en CMS-koppeling

### 5.1 `data-cms-*` (`content-loader.js`)

| Attribuut | Effect |
| --- | --- |
| `data-cms-text` | `textContent` |
| `data-cms-html` | `innerHTML` |
| `data-cms-src` | `img.src` (+ optioneel Netlify images; `{key}_position` / `{key}_zoom`) |
| `data-cms-alt` | `alt` / `aria-label` |
| `data-cms-href` | `href` |
| `data-cms-mailto` | `mailto:` + waarde |
| `data-cms-youtube` | YouTube-nocookie embed |

Sleutels uit `school-info.json` via prefix `site_` (bijv. `site_email`).

### 5.2 `PAGE_MAP`

| Pad | JSON onder `content/pages/` |
| --- | --- |
| `/`, `/index.html` | `home.json` |
| `/onze-school.html` | `onze-school.json` |
| `/contact.html` | `contact.json` |
| `/schooluren.html` | `schooluren.json` |
| `/opvang-studie.html` | `opvang.json` |
| `/inschrijvingen.html` | `inschrijvingen.json` |
| `/schoolbus.html` | `schoolbus.json` |
| `/schoolraad.html` | `schoolraad.json` |
| `/vriendenkring.html` | `vriendenkring.json` |
| `/jobs.html` | `jobs.json` |
| `/praktisch.html` | `praktisch.json` |
| `/agenda.html` | `agenda.json` (hero; events apart) |
| `/documenten.html` | `documenten.json` (hero; lijst apart) |

**`/team.html` staat expres niet in `PAGE_MAP`.** Team = `team-loader.js` → `content/team.json`. Op `team.html` laadt `content-loader.js` vooral `site_*`.

Foutafhandeling: `content-loader` geeft vaak stil `null`; agenda/documenten/team loggen `console.warn` / `console.error`.

### 5.3 Overige loaders

- **Agenda:** groepeert op schooljaar (sept–aug) daarna maand; affiche-afbeelding of knop “Bekijk affiche (PDF)”.
- **Documenten:** lijst + downloadlink.
- **Team:** secties/subsecties op `section`; sortering op `order`.

### 5.4 Wat hardcoded in HTML blijft

Navigatie, logo, footerstructuur, social links, Hanssens-bestel-URL’s, en de meeste Praktisch-tegels (CMS heeft daar alleen hero-titel/-ondertitel). Wijzigingen = code commits op alle relevante `*.html`.

---

## 6. Decap CMS — functionaliteit en werking

Config: `admin/config.yml`.

```yaml
backend:
  name: git-gateway
  branch: main
media_folder: "assets/pictures"
public_folder: "/assets/pictures"
locale: "nl"
```

Geen `site_url` / `local_backend` in config. Publicatieknoptekst komt uit Decap NL-UI (doorgaans “Publiceer”; niet hardcoded in de repo).

### 6.1 Collecties → bestanden

| CMS-label | Entry | Bestand |
| --- | --- | --- |
| Team | Teamleden | `content/team.json` (`members[]`) |
| Algemene Instellingen | Team Groepsfoto | `content/settings/team-photo.json` |
| Algemene Instellingen | Schoolgegevens | `content/settings/school-info.json` |
| Schoolagenda | Agenda Evenementen | `content/agenda/events.json` (`events[]`) |
| Documenten | Downloadbare Documenten | `content/documenten.json` (`documents[]`) |
| Pagina-inhoud | Homepage, Contact, Onze school, … | `content/pages/*.json` |

**Pagina-inhoud-entries:** Homepage, Contact, Onze school, Inschrijvingen, Jobs, Opvang en studie, Schooluren, Schoolbus, Schoolraad, Vriendenkring, Praktisch (alleen hero), Agenda pagina (alleen hero), Documenten pagina (alleen hero).

### 6.2 Teamvelden (technisch)

Per lid o.a.: `section` (directie | kleuterklassen | lager | bijzonder | admin | opvang), `subsection`, `name`, `role`, `email`, `photo`, `photo_position`, `photo_zoom`, `order`. Geen per-veld `media_folder` → nieuwe uploads → `assets/pictures/`. Bestaande content kan `/assets/team/…` gebruiken.

### 6.3 Agenda / affiche / pop-up

Velden o.a.: `date`, `date_end`, `title`, `time`, `description`, `affiche`, `show_as_popup`, `popup_from`, `popup_until`.

- Affiche: `widget: file`, `media_folder: "/assets/affiches"`, `public_folder: "/assets/affiches"`, `choose_url: false`.
- `admin/affiche-popup-fields.js`: verbergt van/tot in de UI als toggle uit staat.
- `admin/affiche-popup-guard.js` (preSave): houdt de **laatste** enabled pop-up in de lijst; schakelt andere uit; vult lege `popup_from`/`popup_until` vanuit eventdatums (ondersteunt ook legacy nested `popup.enabled` indien aanwezig).
- `js/affiche-popup.js` (runtime, alleen homepage): filtert `show_as_popup` + affiche + datumvenster + niet-gezien; kiest **vroegste** `date`; markeert gezien in `sessionStorage` (`polderhart-affiche-seen:`).
- Datums leeg op de site: from ← `date`; until ← `date_end` of `date`.
- PDF-pop-up: PDF.js 3.11.174 (cdnjs) rendert pagina 1 naar canvas; fallback-link bij fout. Afbeeldingen als `<img>`.

### 6.4 Documenten

`title`, `description`, `file`. Geen eigen `media_folder` → nieuwe uploads → `assets/pictures/`. Bestaande paden kunnen `/assets/docu/…` of `/assets/pictures/…` zijn.

### 6.5 Schoolbus-routes

`route_image_1` / `route_image_2`: `media_folder`/`public_folder` `/assets/docu/`.

### 6.6 Overige pagina-features

- **Onze school:** o.a. `film_youtube` → nocookie-embed via `data-cms-youtube`.
- **Schoolraad:** groepsleden als HTML-tekstvelden (`group*_members`); geen strikte validatie in code.
- **Schoolgegevens:** o.a. `email` vs `email_href`, `phone_display` vs `phone_href`.

### 6.7 Media-samenvatting

| Type | Nieuwe CMS-upload |
| --- | --- |
| Standaard beelden / document-PDF’s | `assets/pictures/` |
| Affiches | `assets/affiches/` |
| Schoolbus-routes | `assets/docu/` |
| Teamfoto / groepsfoto | `assets/pictures/` (tenzij bestaand pad elders) |

Uploads gaan mee in de Git-commit en de Netlify-deploy.

### 6.8 Admin-scripts laden

`admin/index.html` laadt in volgorde: Identity-widget → Decap → `preview.js` → `affiche-popup-guard.js` → `affiche-popup-fields.js`.

`preview.js` registreert `CMS.registerPreviewTemplate('team', …)` met platte `name`/`photo`-velden; live data is een `members`-lijst — preview niet als betrouwbaar aannemen zonder handmatige check.

---

## 7. Authenticatie en externe diensten

| Dienst | Rol in dit project |
| --- | --- |
| Netlify Identity | CMS-login; invite/reset |
| Git Gateway | CMS mag naar `main` committen |
| Netlify hosting | Publish root; redirects; images |
| GitHub | Bron van waarheid voor code + content |
| unpkg Decap | CMS-runtime |
| cdnjs PDF.js | Alleen bij PDF-pop-up |
| YouTube nocookie | Optionele schoolfilm |
| Hanssens / social | Hardcoded HTML-URL’s |

**Identity-widget staat alleen op `/admin/`.** Invite/recovery die op `/` landen zonder redirect naar `/admin/` kunnen falen — controleer externe Identity site-URL (*niet in repo*).

Minimaal nodig (extern): Netlify ↔ GitHub `main`, Identity aan, Git Gateway aan, DNS naar Netlify.

CMS-gebruikers uitnodigen gebeurt in Netlify Identity (dashboard), niet in Decap-config.

CDN/runtime-URL’s:

- `https://unpkg.com/decap-cms@^3.0.0/dist/decap-cms.js`
- `https://identity.netlify.com/v1/netlify-identity-widget.js`
- `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js` (+ worker)

---

## 8. Git, main en Netlify-deploy

Decap schrijft naar **`main`**. Elke CMS-publish is een commit op `main` → automatische Netlify-deploy. Pull altijd vóór codewijzigingen.

```bash
git checkout main
git fetch origin
git pull origin main
```

Code pushen:

```bash
git checkout main
git pull origin main
git status
git add <bestanden>
git commit -m "Korte uitleg van de wijziging."
git push origin main
```

- Geen `git push --force` op `main` (vernietigt CMS-contentgeschiedenis in Git).
- Push naar `main` = productie.
- Historische branches (`develop`, `affiche`, `feature/videos`, …) zijn geen productiebron tenzij gemerged.

`netlify.toml`:

```toml
[[redirects]]
  from = "/*.html"
  to = "/:splat.html"
  status = 200
  force = false

[build]
  publish = "/"

[build.environment]
  NODE_VERSION = "20"
```

Deploystatus: Netlify-dashboard of GitHub-checks (*dashboard-URL niet in repo*).

### Conflicten

```bash
git status
git log --oneline --graph --decorate -20
git pull origin main
# los content/** voorzichtig op — remote schoolcontent vaak behouden
```

### Herstel zonder massale contentvernietiging

```bash
git log --oneline main
git checkout <goede-commit-hash> -- pad/naar/bestand
git commit -m "Herstel bestand naar bekende goede versie."
git push origin main
```

Vermijd `git reset --hard` + force-push op `main`. Identity-accounts staan niet in Git; force-push wist die niet, wel site/content in Git.

Eerdere Netlify-deploy opnieuw publiceren (*dashboard-UI niet verifieerbaar*) kan Git en live laten divergeren tot je Git aligneert.

---

## 9. Uitbreiden

### Nieuwe pagina

1. `nieuwe-pagina.html` (nav/footer consistent).  
2. `content/pages/nieuwe-pagina.json`.  
3. Pad in `PAGE_MAP` (`content-loader.js`).  
4. `data-cms-*` in HTML.  
5. File-entry under **Pagina-inhoud** in `admin/config.yml`.  
6. Navigatielinks in alle relevante HTML-templates.  
7. Lokaal testen → commit → push `main` (of team-PR-proces).

### Nieuw CMS-veld op bestaande pagina

JSON-key + veld in `config.yml` + `data-cms-*` (of loader-aanpassing).

### Nieuw list-item type / collectie

Spiegel bestaande `files`/`list`-patronen in `config.yml`; zorg dat de corresponderende loader of `data-cms-*` de keys kent.

---

## 10. Bekende beperkingen

- Geen lokale CMS-publish zonder productie-Identity/Gateway.  
- Pop-up: guard (laatste in lijst) ≠ runtime pick (vroegste datum).  
- Pop-up één keer per browsersessie.  
- PDF-pop-up afhankelijk van CDN PDF.js.  
- Decap conditional fields: van/tot via custom UI-script, geen native condition.  
- Team-previewtemplate mogelijk misaligned met `members[]`.  
- Legacy teamfiles + verouderd commentaar in `team-loader.js`.  
- Fontbestanden met “TRIAL” in de naam — licentie *handmatig te checken*.  
- Image optimization alleen zinvol op Netlify-hostnames (niet localhost).  
- HEIC e.d. in `assets/` kunnen in browsers falen.

---

## 11. Niet wijzigen zonder plan

| Onderdeel | Risico |
| --- | --- |
| `backend` / `branch: main` in `config.yml` | CMS schrijft naar verkeerde branch of breekt |
| Identity / Git Gateway uitzetten | School kan niet meer publiceren |
| Massale herschrijving `content/**` | Schoolcontent weg |
| Secrets committen | Lek; `.gitignore` negeert o.a. `credentials.local.md`, `.env*` |
| Force-push `main` | Geschiedenis/CMS-commits kwijt |
| Blind wissen `content/team/*` | Legacy/onbekende afhankelijkheden |
| Affiche `media_folder` zonder migratie | Kapotte paden in events |
| Nav/footer in één HTML vergeten te syncen | Inconsistente menu’s |

---

## 12. Troubleshooting

### CMS-login faalt

Identity-account, wachtwoord/reset, `/admin/`-URL (www/apex), Identity enabled, widget alleen op admin. Escalate: Netlify Identity-instellingen + redirect-URL.

### Publish faalt

Sessie verlopen; Gateway/rechten; netwerk; conflict op `main`. Opnieuw inloggen; `git pull` op remote bekijken; Gateway-logs in Netlify.

### Content niet live

Niet gepubliceerd; deploy pending/failed; browsercache. Check Netlify deploy log; hard refresh.

### Media 404

Pad in JSON ≠ bestand in repo; affiche gekozen uit verkeerde library zonder upload naar `affiches/`; document-PDF in `pictures` vs `docu`. Vergelijk JSON-pad met `git ls-files assets/…`.

### Pop-up ontbreekt / blijft hangen

Toggle/datums; sessionStorage; niet op homepage; andere pop-up disabled door guard; PDF.js geblokkeerd. Debug: `events.json` + Network (PDF.js) + Application → sessionStorage.

### Agenda/team/documenten leeg

JSON-fetch 404/ CORS (verkeerde server root); console errors; lege arrays.

### Git push rejected

```bash
git pull origin main
# conflicten oplossen
git push origin main
```

Geen force op `main`.

### Lokale server

```bash
# verkeerde cwd → 404 op /content/...
cd /pad/naar/polderhart
lsof -iTCP:8765 -sTCP:LISTEN   # poort bezet?
python3 -m http.server 8765 --bind 127.0.0.1
```

### Site down

DNS/Netlify status — buiten deze repo; credentials/hostingbeheerder.

---

## 13. Niet verifieerbaar vanuit de codebase

Aanvullen via overgedragen credentials / dashboards (niet committen):

| Onderwerp | Te bevestigen |
| --- | --- |
| Canonieke URL | www vs. apex, redirects, TLS |
| Netlify | Sitenaam, dashboard-URL, plan, GitHub-koppeling |
| Identity | Invite-only, e-mailtemplates, site-URL → `/admin/`, userlijst |
| Git Gateway | Enabled, rollen |
| GitHub | Eigenaarschap, wie mag pushen, branch protection |
| DNS / registrar | Records, verlenging, verantwoordelijke |
| Credentials-pakket | Bestandsnaam (lokaal o.a. `credentials.local.md` in `.gitignore`), inhoud, bewaarplaats |
| Decap UI-labels | Exacte knopteksten in live CDN-build |
| Deploy-monitoring | Hoe zien school/dev dat publish live is |
| Fontlicenties | TRIAL-fonts commercieel ok? |
| Externe URL’s | Hanssens, social, YouTube |
| Team-preview | Of `preview.js` nuttig is in productie-CMS |
| Image CDN | Of `/.netlify/images` op huidige plan blijft werken |

---

*Gebaseerd op de repository (HTML/CSS/JS, `admin/config.yml`, `netlify.toml`, contentstructuur). School-CMS-stappen staan in de aparte gebruikershandleiding.*
