# Site și MyToast pentru alt club

Codul e scris pentru Timișoara Toastmasters, dar tot ce ține de club stă în două locuri:

1. **`club.config.js`**: valorile pe care le citește codul (serverul, MyToast, uneltele din `/admin`). Se schimbă o dată, iar emailurile, calendarul, agendele, ecusoanele, rapoartele și sincronizarea DCP le iau de acolo.
2. **Conținutul**: paginile publice, textele, pozele și asistentul Toasty. Sunt ale fiecărui club și se scriu de la zero (lista de mai jos).

## 1. `club.config.js`

| Câmp | Ce e | Exemplu |
|---|---|---|
| `name`, `short`, `city` | numele clubului; numele fără „Toastmasters” (meniul lateral); orașul (albumele noi din galerie) | `Timișoara Toastmasters`, `Timișoara`, `Timișoara` |
| `nameAscii` | numele fără diacritice (fișierele de calendar) | `Timisoara Toastmasters` |
| `tagline` | sub nume, pe agende, ecusoane și rapoarte | `Where Leaders Are Made` |
| `number` | numărul clubului, cu zerourile din față; din el se face linkul la raportul DCP | `01269633` |
| `region`, `district`, `division`, `area`, `chartered` | pagina „Club” din MyToast (sincronizarea DCP le actualizează zilnic) | |
| `domain`, `vercelHost` | domeniul site-ului și adresa proiectului pe Vercel (CORS, linkuri în emailuri, statistici) | |
| `timeZone` | ora clubului | `Europe/Bucharest` |
| `clubEmails` | adresele clubului care intră în MyToast ca admin, fără să fie în lista de membri | |
| `noreply` | expeditorul emailurilor, dacă Vercel nu are `RESEND_FROM` / `FROM_EMAIL` | |
| `cloudinary` | contul Cloudinary al pozelor (numele apare în fiecare adresă de imagine, nu e secret) | |
| `meeting` | ziua (`weekday`: 0 duminică … 3 miercuri … 6 sâmbătă), numele zilei (`day`), ora, durata, dacă ultima ședință din lună e în engleză (`englishLast`) | |
| `venue` | clădirea, etajul, adresa, forma scurtă, linkul Google Maps și varianta în engleză | |
| `links` | Facebook, Instagram, LinkedIn (pagina „Club”, emailul de confirmare) | |
| `officers` | board-ul de pornire, până se salvează lista de membri în MyToast | |

Fișierul e public, ca tot repository-ul: **nicio cheie secretă aici**. Cheile stau în Vercel (punctul 2).

Ce salvează board-ul în MyToast (ofițerii, locația de pe agendă, zilele fără ședință, datele clubului din DCP) are prioritate față de `club.config.js`.

## 2. Conturi și variabile în Vercel

Fiecare club are conturile lui și baza lui de date (membrii unui club nu ajung la altul).

| Serviciu | Variabile |
|---|---|
| Upstash Redis (baza de date) | `KV_REST_API_URL`, `KV_REST_API_TOKEN` sau `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (le pune Vercel când conectezi baza) |
| Resend (emailuri: codul de login, remindere, invitații) | `RESEND_API_KEY`, `RESEND_FROM` sau `FROM_EMAIL` (domeniul verificat în Resend), opțional `REPLY_TO` (implicit prima adresă din `clubEmails`). În DNS, pe lângă recordurile cerute de Resend, pune și un TXT `_dmarc` cu `v=DMARC1; p=none`: fără el Gmail și Yahoo trimit mailurile în Spam |
| Formularul de vizită | `CLUB_EMAIL` (unde ajung cererile) |
| Cloudinary (galerie, blog) | `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (sau `CLOUDINARY_URL`) |
| Admin și cron | `ADMIN_PASSWORD`, `ADMIN_SECRET`, `CRON_SECRET`, `DEV_ACCESS_TOKEN` |
| Opționale | `ANTHROPIC_API_KEY` (Toasty, completarea agendei, textele diplomelor), `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` (citirea cu voce), `GOOGLE_MAPS_API_KEY` (Toasty: drumul până la sală), `REMINDER_TO`, `PATHWAYS_URL`, `CMS_BRANCH`, `DEV_AS`, `DASH_SEED_ROSTER` (doar Preview: lista de membri de test, base64 JSON) |

## 3. Conținut de rescris

- **Paginile publice**: `home.html`, `despre-noi.html`, `contact.html`, `galerie.html`, `blog.html`, `links.html`, `cookies.html`, `404.html`, `vot.html`. Au textele, titlurile și datele pentru Google (SEO) ale clubului, scrise direct în pagină, ca Google să le vadă.
- **Traducerile site-ului public**: `i18n.js`.
- **Google și instalarea pe telefon**: `sitemap.xml`, `robots.txt`, `manifest.json`, `dashboard.webmanifest`.
- **Pozele și logoul**: `Images/`, `logo.*`, `member-photos.js` și `Profile Pictures/`.
- **Blogul și galeria**: `content/blog/`, `blog-posts.json`, `content/gallery.json`.
- Folderul `timisoara-toastmasters/` e un proiect Next.js vechi, nefolosit de site. Nu se copiază.
- **Toasty**: `api/chat.js`, promptul cu istoria clubului, transportul până la sală, prețurile și linkurile.
- **Istoricul evenimentelor**: `api/_lib/club-events.js`.
- **Lista de membri de pornire**: `admin/club-data.js` (`members`, `importAliases`, `importExclude`). Se poate goli; lista reală vine din importul exportului Toastmasters în MyToast.
- **Pauza de iarnă**: `api/_lib/site-store.js` (`DEFAULT_NO_MEETING`) și aceeași listă în `dashboard.js` (`NO_MEETING`). Apoi se ține din MyToast › Administrare site.

## 4. De verificat dacă ziua, limba sau ora diferă

- **Ziua ședinței alta decât miercuri**: textele din MyToast se formează singure („Ședințele sunt în fiecare joi…”), dar traducerile lor în engleză din `dashboard-i18n.js` sunt scrise pentru „miercuri”. Se adaugă intrări pentru noua zi. La fel textul „miercuri seara” al blogului în engleză, din `i18n.js` (`blog-cta-text`).
- **Fus orar în afara României**: `api/_lib/ics.js` are regulile de oră de vară pentru `Europe/Bucharest` (blocul `VTIMEZONE` și `TZID`). Se înlocuiesc cu ale noului fus.
- **Misiunea clubului de pe agendă** (`admin/agenda.html`, `mission`) e misiunea standard Toastmasters, în română și engleză. Se schimbă doar dacă clubul o scrie altfel.

## 5. Pornirea

1. Schimbi `club.config.js` și conținutul de mai sus, conectezi un proiect Vercel nou și pui variabilele.
2. Te loghezi în MyToast cu adresa din `clubEmails`.
3. Importi exportul de membri din Club Central (MyToast › Club › Administrare).
4. Verifici ofițerii, zilele fără ședință (Administrare site) și pagina „Club”. Datele DCP apar după prima sincronizare de noapte.
