/* MyToast in English. The same tmt_lang key as the site (its globe switch): "en" shows MyToast in English.
   How it works: MyToast builds its pages in Romanian; right after anything is put on the page, its texts
   (and placeholder, aria-label, title) are looked up here, RO → EN, before the browser paints.
   - Only what the page shows changes: form values, saved statuses and option values stay Romanian
     (an <option> with no value gets its Romanian text as value before its label is translated).
   - Fields, textareas and anything inside [data-no-tr] are left alone, so names and notes are never touched.
   - A text with no entry stays Romanian. New screens need only new entries below.
   Loaded before dashboard.js, which reads window.TM_LANG for dates and the language switch. */
(function () {
  'use strict';
  var LANG = 'ro';
  try { LANG = localStorage.getItem('tmt_lang') === 'en' ? 'en' : 'ro'; } catch (e) { /* private mode */ }
  window.TM_LANG = LANG;
  document.documentElement.setAttribute('lang', LANG);
  window.TM_TR = function (s) { return s; };
  if (LANG !== 'en') return;

  var D = {
    /* ── Sign-in, top bar, menus, settings ── */
    "MyToast, pentru membri și ofițeri": "MyToast, for members and officers",
    "Intră în MyToast": "Sign in to MyToast",
    "Emailul tău din lista clubului": "Your email from the club list",
    "Trimite-mi un cod": "Send me a code",
    "Codul de 6 cifre din email": "The 6-digit code from the email",
    "Intră": "Sign in",
    "Alt email": "Another email",
    "nume@exemplu.ro": "name@example.com",
    "Meniu": "Menu", "Meniu rapid": "Quick menu",
    "Profilul meu": "My profile",
    "Ieși": "Sign out", "Ieși din cont": "Sign out",
    "Dispozitive conectate": "Connected devices", "acest dispozitiv": "this device", "Deconectează": "Sign out",
    "Deconectează toate": "Sign out all", "Deconectează celelalte dispozitive": "Sign out all other devices",
    "Niciun dispozitiv conectat.": "No devices signed in.", "Nimeni conectat încă.": "Nobody signed in yet.",
    "Rămâi conectat 90 de zile pe fiecare dispozitiv pe care ai intrat cu codul de pe email. Dacă nu recunoști unul, deconectează-l.": "You stay signed in for 90 days on each device where you entered the email code. If you don't recognise one, sign it out.",
    "Fiecare intrare cu codul de pe email rămâne activă 90 de zile. Un dispozitiv deconectat cere din nou cod.": "Each sign-in with the email code lasts 90 days. A signed-out device needs a new code.",
    "Cine e conectat la MyToast și de pe ce. Atinge un nume ca să deconectezi dispozitivele.": "Who is signed in to MyToast and on what. Tap a name to sign their devices out.",
    "Ieși din cont pe acest dispozitiv?": "Sign out on this device?", "Deconectezi toate celelalte dispozitive?": "Sign out all other devices?",
    "Dispozitivul e deconectat.": "The device is signed out.", "Un dispozitiv deconectat.": "One device signed out.",
    "Ai fost deconectat de pe acest dispozitiv. Intră din nou.": "This device was signed out. Sign in again.", "Intră din nou.": "Sign in again.",
    "Dispozitivul nu mai e conectat.": "The device is no longer signed in.", "Contul clubului": "Club account",
    "Dispozitivele se văd doar când ești intrat cu codul primit pe email.": "Devices are shown only when you signed in with the email code.",
    "ieri": "yesterday",
    "Setări": "Settings", "Aspect": "Appearance", "Accesibilitate": "Accessibility",
    "Mod întunecat": "Dark mode", "Stil modern": "Modern style",
    "Sticlă pe albastru. Oprit: stilul clasic.": "Glass on blue. Off: the classic style.",
    "Mărimea textului": "Text size", "Fără animații": "No animations",
    "Paginile și meniurile apar instant.": "Pages and menus appear instantly.",
    "Contrast ridicat": "High contrast", "Texte mai clare, panouri opace.": "Clearer text, solid panels.",
    "Subliniază linkurile": "Underline links",
    "Vezi ca": "View as", "membru obișnuit": "regular member", "Oricine din club": "Anyone in the club",
    "Ofițeri": "Officers", "Unelte": "Tools",
    "Înscriere la roluri": "Role sign-up", "Roluri": "Roles",
    "Formulare roluri": "Role forms", "Formulare": "Forms",
    "Calendar": "Calendar", "Statistici ședințe": "Meeting statistics", "Statistici": "Statistics",
    "Parcursul meu": "My journey", "Parcurs": "Journey",
    "Mentorat": "Mentoring", "Diplome": "Certificates",
    "MyToast de rol": "Officer MyToast", "Rolul meu": "My role",
    "Board idei": "Idea board", "Membri": "Members",
    "Agenda maker": "Agenda maker", "Cuvântul serii": "Word of the evening", "Ecusoane": "Name badges",
    "Administrare site": "Site admin", "Articole blog": "Blog articles",
    "Admin": "Admin", "Ofițer": "Officer", "ofițer": "officer", "Membru": "Member", "membru": "member",
    "· parolă board": "· board password", "· link dev": "· dev link",

    /* ── Common ── */
    "Salvează": "Save", "Anulează": "Cancel", "Închide": "Close", "Șterge": "Delete", "Modifică": "Edit",
    "Editează": "Edit", "Adaugă": "Add", "Continuă": "Continue", "Pauză": "Pause", "Vezi": "View",
    "Vezi tot": "View all", "Caută": "Search", "Caută un nume": "Search for a name", "Caută după nume": "Search by name",
    "Azi": "Today", "azi": "today", "Mâine": "Tomorrow", "mâine": "tomorrow", "Data": "Date", "Când": "When",
    "Nume": "Name", "Email": "Email", "Funcție": "Position", "Mentor": "Mentor", "Mentee": "Mentee", "Mentees": "Mentees",
    "Path": "Path", "Nivel": "Level", "Proiect": "Project", "Status": "Status", "Note": "Notes", "Notă": "Note",
    "alege": "choose", "Alege": "Choose", "Nimeni": "Nobody", "Alt nume": "Another name", "invitat sau nou": "guest or new",
    "Numele complet": "Full name", "Gata": "Done", "Trimite": "Send", "Trimis. Mulțumim!": "Sent. Thank you!",
    "Se încarcă…": "Loading…", "Nimic încă.": "Nothing yet.", "Adăugat.": "Added.", "Șters.": "Deleted.", "Ștearsă.": "Deleted.",
    "Ștergi rândul?": "Delete this row?", "Apasă „+ Adaugă”.": "Tap “+ Add”.", "Adaugă:": "Add:",
    "Poți modifica": "You can edit", "Copiază linkul": "Copy link", "Descarcă": "Download",
    "Mai": "More", "și": "and", "din": "of", "la": "at", "în": "in", "pe": "on",
    "Ședința": "Meeting", "ședință": "meeting", "ședințe": "meetings", "Ședință": "Meeting",
    "rol": "role", "roluri": "roles", "discurs": "speech", "discursuri": "speeches",
    "membri": "members", "zile": "days", "minute": "minutes", "pași": "steps", "postări": "posts", "tranzacții": "transactions",
    "în engleză": "in English", "în română": "in Romanian",
    "Ședință în engleză": "Meeting in English", "Ședință în română": "Meeting in Romanian",

    /* ── Weekdays and months that still arrive as text (dates are formatted in English by dashboard.js) ── */
    "Lun": "Mon", "Mar": "Tue", "Mie": "Wed", "Joi": "Thu", "Vin": "Fri", "Sâm": "Sat", "Dum": "Sun",

    /* ── Profile, person card, committee ── */
    "Schimbă poza": "Change photo", "Poza de profil": "Profile photo",
    "Membru din": "Member since", "membru din": "member since",
    "Cotizație plătită până la": "Dues paid until", "Din exportul clubului": "From the club export",
    "Despre mine": "About me",
    "Câteva rânduri despre tine: ce lucrezi, ce vrei să exersezi în club": "A few lines about you: what you do, what you want to practise in the club",
    "Numele și emailul le actualizează secretarul clubului.": "The club secretary updates your name and email.",
    "Alege alta din telefon": "Choose another from your phone", "Alege una din telefon": "Choose one from your phone",
    "Poza ta": "Your photo", "Poza clubului": "The club's photo",
    "Inițialele": "Initials", "Revino la ea": "Switch back to it", "Folosită acum": "In use now",
    "Ai revenit la poza clubului.": "You switched back to the club's photo.", "Poza e schimbată.": "Photo changed.",
    "Alege o imagine.": "Choose an image.",
    "Imaginea nu a putut fi deschisă. Încearcă o poză JPG sau PNG.": "The image could not be opened. Try a JPG or PNG photo.",
    "Se încarcă profilul…": "Loading the profile…", "Nu e în lista membrilor clubului.": "Not in the club's member list.",
    "Profilul nu s-a putut încărca.": "The profile could not be loaded.",
    "ultimul rol": "last role", "Ziua de naștere": "Birthday", "Următorul rol": "Next role",
    "În comitet": "On the committee", "Pagina funcției": "Position page", "Invitat": "Guest",
    "Președinte": "President", "VP Educație": "VP Education", "VP Membri": "VP Membership", "VP Relații Publice": "VP Public Relations",
    "Trezorier": "Treasurer", "Sergent": "Sergeant at Arms", "Secretar": "Secretary",
    "Președinte precedent": "Immediate Past President", "Fost Președinte": "Immediate Past President",
    "Vicepreședinte Educație": "VP of Education", "Vicepreședinte Membri": "VP of Membership",
    "Vicepreședinte Relații Publice": "VP of Public Relations",
    "Conduce și coordonează întâlnirile clubului": "Leads and coordinates the club's meetings",
    "Dezvoltă echipa de lideri și susține membrii": "Develops the leadership team and supports members",
    "Stabilește direcția strategică și viziunea clubului": "Sets the club's strategic direction and vision",
    "Coordonează programul educațional al clubului": "Coordinates the club's educational program",
    "Planifică discursurile și rolurile din întâlniri": "Plans speeches and meeting roles",
    "Sprijină dezvoltarea și progresul membrilor": "Supports members' development and progress",
    "Recrutează și integrează membri noi în club": "Recruits and onboards new members",
    "Menține contactul cu membrii și le oferă suport": "Stays in touch with members and offers support",
    "Recunoaște contribuțiile și motivează implicarea membrilor": "Recognizes contributions and motivates member involvement",
    "Promovează clubul pe rețelele sociale și în comunitate": "Promotes the club on social media and in the community",
    "Dezvoltă parteneriate și relații cu organizații externe": "Develops partnerships and relationships with external organizations",
    "Gestionează comunicarea și imaginea publică a clubului": "Manages the club's communication and public image",
    "Gestionează documentele și procesele verbale ale clubului": "Manages the club's documents and meeting minutes",
    "Păstrează evidența ședințelor și a deciziilor boardului": "Keeps records of meetings and board decisions",
    "Administrează corespondența și arhiva clubului": "Handles the club's correspondence and archive",
    "Administrează și gestionează finanțele clubului": "Manages and administers the club's finances",
    "Întocmește bugetul anual și rapoartele financiare": "Prepares the annual budget and financial reports",
    "Asigură transparența financiară și respectarea procedurilor financiare ale organizației": "Ensures financial transparency and compliance with the organization's financial procedures",
    "Menține ordinea și disciplina în timpul întâlnirilor": "Maintains order and discipline during meetings",
    "Asigură desfășurarea fluentă a ședințelor de club": "Ensures club meetings run smoothly",
    "Oferă sprijin liderilor de rol și membrilor atunci când este necesar": "Supports role-takers and members whenever needed",
    "Oferă continuitate și consultanță echipei de conducere": "Provides continuity and guidance to the leadership team",
    "Susține dezvoltarea strategică pe termen lung a clubului": "Supports the club's long-term strategic development",
    "Este mentor și resursă pentru liderii clubului": "Serves as a mentor and resource for the club's leaders",

    /* ── Home ── */
    "Comitetul clubului": "Club committee", "Rolurile mele": "My roles", "Evenimente": "Events",
    "Zile de naștere": "Birthdays", "30 de zile": "30 days",
    "Top 5 · cele mai multe roluri": "Top 5 · most roles", "din 2027": "since 2027", "Clasament roluri": "Role ranking",
    "Nu ai niciun rol în următoarele ședințe.": "You have no roles in the coming meetings.",
    "Alege unul": "Pick one", "Adaugă unul": "Add one", "Niciun eveniment programat.": "No events scheduled.",
    "Nicio zi de naștere în următoarele 30 de zile": "No birthdays in the next 30 days",
    "(lista de membri nu e încă importată)": "(the member list is not imported yet)",
    "Niciun rol în clasamentul din 2027 încă.": "No roles in the 2027 ranking yet.",
    "Niciun rol în agendele salvate sau în istoricul clubului.": "No roles in the saved agendas or in the club history.",
    "cerere de rol așteaptă": "role request is waiting", "cereri de roluri așteaptă": "role requests are waiting",
    "aprobarea ta": "for your approval",
    "Ce aprobi intră automat în agendă.": "What you approve goes straight into the agenda.",
    "Vezi cererile": "See the requests",
    "Agenda, cuvântul serii, Basecamp": "Agenda, word of the evening, Basecamp",
    "Secțiunile funcției tale": "Your position's sections", "Discursuri, obiective, cotizație": "Speeches, goals, dues",
    "Ședințe și evenimente": "Meetings and events", "Următoarea ședință": "Next meeting",
    "roluri libere din": "free roles out of", "· tu ești": "· you are", "Ia un rol": "Take a role", "Vezi rolurile": "See the roles",
    "Toate secțiunile": "All sections", "Activitatea mea": "My activity",
    "Ședința de miercuri": "Wednesday's meeting", "de la 19:30 la 21:00": "from 19:30 to 21:00",
    "e ședință": "there's a meeting", "zile până la ședință": "days until the meeting", "Bine ai revenit,": "Welcome back,",
    "Nicio ședință programată deocamdată.": "No meeting scheduled yet.",
    "mai e un rol liber.": "one role is still free.", "mai sunt": "there are still", "roluri libere.": "free roles.",
    "discurs disponibil": "speech available", "Ține un discurs": "Give a speech",
    "Încă fără path": "No path yet", "din 5": "of 5", "la VPE": "with the VPE",
    "Roluri îndeplinite": "Roles done", "Următoarele roluri": "Upcoming roles",
    "Programează discurs": "Schedule a speech", "Adaugă obiectiv": "Add a goal", "· tu": "· you",
    "Progres DCP": "DCP progress",

    /* ── Roles: sign-up, review, assign ── */
    "Cererile membrilor apar ca „în așteptare”. Ce aprobi intră automat în agenda ședinței. Un rol liber îl poți asigna direct cuiva, iar pe oricine îl poți scoate din rol.": "Members' requests show as “pending”. What you approve goes straight into the meeting agenda. You can assign a free role directly to someone, and take anyone off a role.",
    "Alegi un rol, VPE îl aprobă, apoi apare automat în agenda ședinței. Dacă nu mai poți ajunge, renunță din timp.": "Pick a role, the VPE approves it, then it appears in the meeting agenda. If you can no longer make it, give it up in good time.",
    "cerere așteaptă": "request waiting", "cereri așteaptă": "requests waiting",
    "Aprobă sau respinge fiecare rol mai jos, sau pe toate odată.": "Approve or reject each role below, or all at once.",
    "Aprobă tot": "Approve all", "Aprobă": "Approve", "Respinge": "Reject", "în așteptare": "pending",
    "Asignează": "Assign", "Renunț": "Give up", "Eliberează": "Free up", "Iau rolul": "Take the role", "liber": "free",
    "Sheet: rol golit": "Sheet: role cleared", "în loc": "instead", "din sheet,": "from the sheet,", "așteaptă VPE": "waiting for the VPE",
    "Aprobat. Rolul e în agendă.": "Approved. The role is in the agenda.", "Cererea a fost respinsă.": "The request was rejected.",
    "rol aprobat": "role approved", "roluri aprobate": "roles approved", "și trecute în agendă.": "and added to the agenda.",
    "nu mai erau libere.": "were no longer free.",
    "Cererea a ajuns la VPE. După aprobare apari în agenda din": "Your request reached the VPE. Once approved you'll be in the agenda for",
    "Gata, ești în agenda din": "Done, you're in the agenda for",
    "Discursul tău,": "Your speech,", "poți completa și mai târziu": "you can fill this in later",
    "se poate completa și mai târziu": "can be filled in later",
    "Titlul discursului": "Speech title", "ex. Ice Breaker": "e.g. Ice Breaker",
    "Rolul e din nou liber.": "The role is free again.", "Scoate din rol": "Remove from role",
    "Atinge un nume: intră direct în agendă.": "Tap a name: it goes straight into the agenda.",
    "Alege cine ia rolul.": "Choose who takes the role.", "Cine ia rolul": "Who takes the role",
    "Discurs confirmat.": "Speech confirmed.", "Discurs șters.": "Speech deleted.", "Discurs respins.": "Speech rejected.",
    "Toastmaster-ul serii": "Toastmaster of the Evening", "Table Topics Master": "Table Topics Master",
    "Evaluator general": "General Evaluator", "Cronometror": "Timer", "Ah-counter": "Ah-Counter", "Gramatician": "Grammarian",
    "Președintele ședinței": "Meeting President", "Vorbitor": "Speaker", "Evaluator": "Evaluator",
    "Numărătoarea voturilor": "Vote count", "Roluri libere": "Free roles", "roluri libere": "free roles",
    "Președinte și admini.": "President and admins.",

    /* ── Role forms ── */
    "Discurs (5-7 min)": "Speech (5-7 min)", "Table Topic": "Table Topic", "Evaluare": "Evaluation", "Ice Breaker": "Ice Breaker",
    "Ce scrii rămâne salvat pe telefonul tău până trimiți formularul.": "What you write stays saved on your phone until you send the form.",
    "Cine vorbește": "Who is speaking", "verde, galben, roșu la limitele clubului": "green, yellow, red at the club's limits",
    "Atinge ecranul complet ca să ieși": "Tap the full screen to exit", "Stop și salvez": "Stop and save",
    "în timp": "on time", "în afara timpului": "over time", "Niciun timp salvat încă.": "No time saved yet.",
    "Salvează cel puțin un timp.": "Save at least one time.", "Adaugă vorbitor": "Add speaker",
    "Adaugă vorbitorii pe măsură ce urcă pe scenă.": "Add the speakers as they go on stage.",
    "Cine a folosit cuvântul serii (și de câte ori)": "Who used the word of the evening (and how many times)",
    "Expresii reușite pe care le-ai auzit": "Good expressions you heard",
    "Ce merită corectat (fără nume, dacă preferi)": "What is worth correcting (no names, if you prefer)",
    "Cuvântul serii:": "Word of the evening:", "Cuvântul serii se alege în": "The word of the evening is chosen in",
    "Subiectele (câte unul pe rând)": "The topics (one per line)", "Cine a răspuns, în ordine": "Who answered, in order",
    "Pe cine evaluezi": "Who you are evaluating", "Ce a mers bine": "What went well", "Ce poate îmbunătăți": "What can be improved",
    "Încheiere și încurajare": "Closing and encouragement",
    "Despre ședință (ritm, timp, organizare)": "About the meeting (pace, timing, organisation)",
    "Despre evaluări": "About the evaluations",
    "Despre rolurile de ajutor (cronometror, Ah-counter, gramatician)": "About the support roles (Timer, Ah-Counter, Grammarian)",
    "Un vot pe persoană. Dacă trimiți din nou, se păstrează ultimul.": "One vote per person. If you send again, the last one counts.",
    "alege din listă sau scrie numele": "pick from the list or type the name", "Votează": "Vote", "Vot": "Vote",
    "Nimeni n-a trimis încă un formular pentru această ședință.": "Nobody has sent a form for this meeting yet.",
    "Cel mai bun vorbitor": "Best speaker", "Cel mai bun evaluator": "Best evaluator", "Cel mai bun Table Topic": "Best Table Topic",
    "Formulare pentru roluri": "Forms for roles",

    /* ── Calendar ── */
    "Ședință specială": "Special meeting", "pauză": "break", "Ședință 19:30": "Meeting 19:30", "Ședință, 19:30": "Meeting, 19:30",
    "Fără ședință (pauză)": "No meeting (break)", "Nimic de acum până la final de lună.": "Nothing from now to the end of the month.",
    "Luna anterioară": "Previous month", "Luna următoare": "Next month",
    "Adaugă în calendarul tău": "Add to your calendar", "Modifică evenimentul": "Edit event", "Ștergi evenimentul?": "Delete the event?",
    "Eveniment nou": "New event", "Titlu": "Title", "Ora": "Time", "Locul": "Place", "Descriere": "Description",

    /* ── Certificates ── */
    "pentru cel mai bun discurs al serii": "for the best speech of the evening",
    "pentru cea mai utilă evaluare a serii": "for the most helpful evaluation of the evening",
    "pentru cel mai bun răspuns la improvizații": "for the best impromptu answer",
    "pentru primul discurs în clubul nostru": "for the first speech in our club",
    "pentru finalizarea unui nivel din programul Pathways": "for completing a level in the Pathways program",
    "pentru participarea la concursul de discursuri": "for taking part in the speech contest",
    "Mulțumire": "Thank you", "Diplomă": "Certificate", "Șablon": "Template", "alege un motiv": "choose a reason",
    "Semnătura 1": "Signature 1", "Semnătura 2": "Signature 2", "Funcția": "Position", "panglică": "ribbon", "fără ornament": "no ornament",
    "Design cu AI": "Design with AI", "Generează text și culori": "Generate text and colours",
    "AI-ul scrie textul și alege culorile, păstrând șablonul ales.": "The AI writes the text and picks the colours, keeping the chosen template.",
    "Descarcă PNG": "Download PNG", "Printează / PDF": "Print / PDF", "Mai multe diplome deodată": "Several certificates at once",
    "Descarcă câte una pentru fiecare": "Download one for each", "Câte un nume pe rând": "One name per line",
    "Previzualizare diplomă": "Certificate preview", "Se acordă": "Awarded", "Se generează…": "Generating…",
    "Gata. Poți modifica orice câmp.": "Done. You can edit any field.",
    "Permite ferestrele pop-up ca să printezi.": "Allow pop-up windows to print.", "Scrie cel puțin un nume.": "Write at least one name.",
    "diplome descărcate.": "certificates downloaded.",

    /* ── Idea board ── */
    "fără etichetă": "no label", "Educație": "Education", "Etichetă": "Label", "Coloană": "Column", "Responsabil": "Owner", "Termen": "Due date",
    "Trage cardurile între coloane. Pe telefon, deschide cardul și alege coloana.": "Drag cards between columns. On a phone, open the card and pick the column.",
    "Card nou": "New card", "Idei": "Ideas", "De făcut": "To do", "În lucru": "In progress", "Făcut": "Done",

    /* ── Statistics ── */
    "Discursuri pregătite": "Prepared speeches", "Discursuri improvizate": "Impromptu speeches",
    "Durata ședinței (minute)": "Meeting length (minutes)", "Durata medie a discursurilor pregătite (minute)": "Average prepared speech length (minutes)",
    "Participanți": "Participants", "Invitați": "Guests", "Pregătite": "Prepared", "Improvizate": "Impromptu", "Durată medie": "Average length",
    "Energie": "Energy", "Implicare": "Engagement", "Calitate": "Quality",
    "% față de luna precedentă": "% vs the previous month", "față de luna precedentă": "vs the previous month",
    "Prima lună cu date": "First month with data", "Medii pe ședință": "Averages per meeting",
    "observația din": "the note from", "Vezi observația": "See the note", "Adaugă observație": "Add a note", "Fără observație": "No note",
    "Durata ședinței": "Meeting length", "Pregătite · medie": "Prepared · average",
    "Urmărește participarea și evoluția ședințelor. Rezumatele se calculează automat din datele fiecărei ședințe.": "Follow attendance and how meetings evolve. The summaries are calculated from each meeting's data.",
    "+ Completează statistica": "+ Fill in the statistics",
    "Participanți / ședință": "Participants / meeting", "Invitați / ședință": "Guests / meeting",
    "Pregătite / ședință": "Prepared / meeting", "Improvizate / ședință": "Impromptu / meeting",
    "Durata medie a ședinței": "Average meeting length", "Evoluție lunară": "Monthly trend",
    "Nu există încă statistici lunare.": "No monthly statistics yet.", "Istoric pe ședințe": "History by meeting",
    "Selectează o lună pentru a vedea înregistrările.": "Select a month to see the records.",
    "Nu există încă statistici pentru ședințe.": "No meeting statistics yet.",
    "Observație ·": "Note ·", "Nu a fost adăugată nicio observație.": "No note has been added.",
    "Editează observația ·": "Edit the note ·", "Observație": "Note", "Observații": "Notes",
    "Observația a fost salvată.": "The note was saved.", "Statistica ședinței": "Meeting statistics",
    "Adaugă statisticile ședinței": "Add the meeting statistics", "Data ședinței": "Meeting date",
    "Observația principală ·": "Main note ·", "Observația lunară a fost salvată.": "The monthly note was saved.",

    /* ── Members ── */
    "Toți": "All", "Noi (6 luni)": "New (6 months)", "Cotizație de plătit": "Dues to pay", "Fără mentor": "No mentor",
    "Fără rol în 60 de zile": "No role in 60 days", "Fără email": "No email",
    "cotizație necunoscută": "dues unknown", "expirată din": "expired since", "până la": "until", "plătită": "paid",
    "Adaugi membri, le editezi profilul sau îi scoți din listă.": "Add members, edit their profiles or remove them from the list.",
    "Doar VPM modifică lista. Tu o poți consulta.": "Only the VPM edits the list. You can view it.",
    "Noi": "New", "în ultimele 6 luni": "in the last 6 months", "Cotizații de plătit": "Dues to pay",
    "expirate sau în 30 de zile": "expired or within 30 days", "Caută după nume, email, mentor": "Search by name, email, mentor",
    "roluri făcute": "roles done", "Nimeni nu se potrivește.": "Nobody matches.", "Lista e goală.": "The list is empty.",
    "Adaugă primul membru sau importă lista mai jos.": "Add the first member or import the list below.",
    "Importă lista mai jos.": "Import the list below.", "Export CSV": "Export CSV", "Membru nou": "New member", "Profil:": "Profile:",
    "Cotizație până la": "Dues until", "Zi de naștere": "Birthday", "Ultimul rol": "Last role", "Următorul": "Next",
    "Roluri totale": "Total roles", "Discursuri totale": "Total speeches", "Funcție în club": "Club position",
    "Nume în exportul Toastmasters": "Name in the Toastmasters export", "Data înscrierii (ultima)": "Joining date (latest)",
    "alege path-ul": "choose the path", "început": "started", "adăugat manual": "added by hand",
    "· din exportul clubului:": "· from the club export:", "doar ofițerii le văd": "only officers see them",
    "Pornește onboarding-ul: apare la „Membri noi”, cotizație la Trezorier și mentorat la VPE": "Start onboarding: appears under “New members”, dues with the Treasurer and mentoring with the VPE",
    "Scoate din club": "Remove from the club", "Adaugă membrul": "Add the member",
    "a fost scos din listă.": "was removed from the list.", "a fost adăugat.": "was added.", "e salvat.": "is saved.",
    "Am adăugat automat:": "Added automatically:",
    "Importă lista clubului (Excel sau CSV)": "Import the club list (Excel or CSV)",
    "Coloana cu telefoane e ignorată și nu ajunge pe server.": "The phone column is ignored and never reaches the server.",
    "Emailurile servesc doar la logarea cu cod.": "Emails are used only to sign in with a code.",
    "Import din exportul Toastmasters": "Import from the Toastmasters export", "funcții în club, credențiale, plăți": "club positions, credentials, payments",
    "Fișierul nu pare a fi un .xlsx.": "The file does not look like an .xlsx.", "Citesc fișierul…": "Reading the file…",
    "Nu am găsit un tabel cu coloanele Nume și E-mail.": "No table with the columns Nume and E-mail was found.",
    "Fără email (nu se vor putea loga):": "No email (they won't be able to sign in):", "Salvează lista": "Save the list",
    "Salvat. Membrii cu email se pot loga acum cu cod.": "Saved. Members with an email can now sign in with a code.",

    /* ── Settings (officers) ── */
    "Formularele de roluri": "Role forms", "Roluri incluse": "Roles included",
    "Limitele cronometrului (minute: verde, galben, roșu)": "Timer limits (minutes: green, yellow, red)", "Roșu": "Red", "Verde": "Green", "Galben": "Yellow", "Tip": "Type",
    "Categorii de vot (câte una pe rând)": "Vote categories (one per line)", "Link de dev fără parolă": "Dev link without password",
    "Cine ce vede": "Who sees what", "Setările formularelor sunt salvate.": "Form settings saved.", "Salvează linkurile": "Save the links",
    "Ultima citire din sheet:": "Last read from the sheet:", "schimbare trimisă la VPE": "change sent to the VPE",
    "schimbări trimise la VPE": "changes sent to the VPE", "Sheet-ul nu a trimis încă nimic.": "The sheet hasn't sent anything yet.",
    "Ultima scriere în sheet:": "Last write to the sheet:", ", reușită.": ", successful.", "eșuată": "failed",
    "Sincronizare cu Google Sheets": "Google Sheets sync", "Atenție:": "Note:",
    "Copiază scriptul": "Copy the script", "Salvează și testează": "Save and test", "Conectează": "Connect", "Deconectează": "Disconnect",
    "Scriptul e copiat. Lipește-l în Apps Script.": "Script copied. Paste it into Apps Script.", "Sincronizarea e oprită.": "Sync is off.",
    "Oprești sincronizarea cu sheet-ul?": "Stop syncing with the sheet?",

    /* ── My journey, mentoring ── */
    "Parcursul meu educațional": "My educational journey", "Următoarele mele roluri": "My upcoming roles", "Înscrie-te": "Sign up",
    "Niciun rol programat.": "No roles scheduled.", "+ Discurs": "+ Speech", "Discurs": "Speech", "Niciun discurs încă.": "No speeches yet.",
    "Cele din agendele clubului sunt deja confirmate. Un discurs care lipsește îl declari aici, iar VPE îl confirmă.": "Those in the club agendas are already confirmed. Declare a missing speech here and the VPE confirms it.",
    "Cotizația mea": "My dues", "Cotizație": "Dues", "Plătită până la": "Paid until",
    "Trezorierul nu a înregistrat încă nicio cotizație pentru tine.": "The Treasurer hasn't recorded any dues for you yet.",
    "Nu ai încă un mentor. VPE alocă mentorii.": "You don't have a mentor yet. The VPE assigns mentors.",
    "mentorul tău": "your mentor", "ești mentorul lui/ei": "you are their mentor", "în board": "on the board", "Roluri făcute": "Roles done",
    "Realizările mele": "My achievements", "Diplome, niveluri, concursuri. Adaugă-le aici.": "Certificates, levels, contests. Add them here.",
    "Ce ai schimba sau ai adăuga în club?": "What would you change or add in the club?", "Sugestie": "Suggestion",
    "Parcursul tău începe cu primul rol.": "Your journey starts with your first role.",
    "Obiectivele mele": "My goals", "Ce vrei să reușești în club? De exemplu: „Ice Breaker până în martie”.": "What do you want to achieve in the club? For example: “Ice Breaker by March”.",
    "· propus de mentorul tău,": "· proposed by your mentor,", "Ștergi discursul?": "Delete the speech?", "ex. Level 2 până în aprilie": "e.g. Level 2 by April",
    "Obiectiv adăugat.": "Goal added.", "Realizare nouă": "New achievement", "Ce ai realizat": "What you achieved",
    "ex. Locul 2 la concursul de Table Topics": "e.g. 2nd place in the Table Topics contest", "Felicitări!": "Congratulations!",
    "Discurs nou": "New speech", "Declară": "Declare", "Declarat. VPE îl va confirma.": "Declared. The VPE will confirm it.",
    "Mulțumim! Sugestia a ajuns la Președinte.": "Thank you! Your suggestion reached the President.",
    "Te-ai alăturat clubului": "You joined the club", "declarat": "declared", "confirmat": "confirmed",
    "întâlnire": "meeting", "+ Link la manualul mentorului": "+ Link to the mentor's handbook",
    "Nu ai niciun mentee în acest moment. VPE alocă mentorii, din MyToast-ul de VPE, secțiunea Mentorat.": "You have no mentees right now. The VPE assigns mentors, in the VPE's MyToast, Mentoring section.",
    "Întâlniri luna asta": "Meetings this month", "notate în jurnal": "logged in the journal", "pași făcuți": "steps done",
    "Următoarea întâlnire": "Next meeting", "nicio dată pusă": "no date set", "niciunul încă": "none yet", "vezi rolurile libere": "see the free roles",
    "Obiective puse de VPE:": "Goals set by the VPE:", "Planul de dezvoltare": "Development plan",
    "Reiese din agende și din exportul clubului": "Based on the agendas and the club export", "În calendar": "In the calendar",
    "La ce lucrați acum": "What you are working on now", "ex. structura discursului, contact vizual, primul rol de evaluator": "e.g. speech structure, eye contact, first evaluator role",
    "Jurnal de mentorat": "Mentoring journal", "+ Notiță": "+ Note", "Doar tu vezi jurnalul.": "Only you see the journal.",
    "Șterge notița": "Delete the note", "Notează aici întâlnirile și ce ați discutat.": "Log your meetings and what you discussed here.",
    "propus de": "proposed by", "Niciun obiectiv. Propune-i unul și îl vede în „Parcursul meu”.": "No goals. Propose one and they'll see it in “My journey”.",
    "Discursuri și roluri": "Speeches and roles", "urmează": "upcoming", "Șterge discursul": "Delete the speech",
    "Niciun rol încă. Un rol de funcție e un început bun.": "No roles yet. A support role is a good start.",
    "Ștergi notița?": "Delete the note?", "Notiță de mentorat": "Mentoring note", "Ce ați discutat": "What you discussed",
    "Notiță salvată.": "Note saved.", "Îl vede în „Parcursul meu”, cu numele tău ca mentor.": "They see it in “My journey”, with your name as mentor.",
    "ex. Ice Breaker până la final de ianuarie": "e.g. Ice Breaker by the end of January",
    "Prima întâlnire de cunoaștere": "First get-to-know-you meeting", "Path ales în Basecamp": "Path chosen in Basecamp",
    "Primul rol de funcție (cronometror, Ah-counter, gramatician)": "First support role (Timer, Ah-Counter, Grammarian)",
    "Primul Table Topic": "First Table Topic", "Primul rol de evaluator": "First evaluator role",

    /* ── Officer MyToast (dashboard-roles.js) ── */
    "nouă": "new", "de aprobat": "to approve", "Nimic nu așteaptă aprobare.": "Nothing is waiting for approval.",
    "ședința din": "the meeting on", "Ultima prezență": "Last attendance", ", cu invitați": ", with guests",
    "din MyToast-ul secretarului": "from the Secretary's MyToast", "de la VPM": "from the VPM", "de la membri": "from members",
    "fără responsabil": "no owner", "Board-ul nu are carduri deschise.": "The board has no open cards.", "cu termenul depășit": "overdue",
    "cheltuială": "expense", "Cheltuieli pe categorii": "Expenses by category", "invitați deveniți membri": "guests who became members",
    "Prezență medie": "Average attendance", "follow-up de făcut azi sau restante": "follow-ups due today or overdue",
    "Toți membrii au avut un rol în ultimele 60 de zile.": "Every member had a role in the last 60 days.",
    "niciun rol": "no role", "are rol": "has a role", "fără status": "no status",
    "Detaliile plăților sunt la Trezorier. Mai jos, „plătit până la” din exportul clubului.": "Payment details are with the Treasurer. Below, “paid until” from the club export.",
    "întârziat": "late", "de plătit": "to pay", "Nicio cotizație nu expiră în următoarele 30 de zile.": "No dues expire in the next 30 days.",
    "din agendele clubului, deja confirmate": "from the club agendas, already confirmed", "declarate și confirmate": "declared and confirmed",
    "fără titlu": "untitled", "Confirmă": "Confirm", "Niciun discurs de confirmat.": "No speeches to confirm.",
    "Niciun rol înregistrat încă.": "No roles recorded yet.",
    "Președintele nu a adăugat încă obiectivele în Club Success Plan.": "The President hasn't added the goals to the Club Success Plan yet.",
    "și încă": "and", "Lista de membri nu e încă importată.": "The member list is not imported yet.", "fără path": "no path", "Fără path": "No path",
    "Nivelul arată câte niveluri sunt finalizate.": "The level shows how many levels are completed.",
    "Niciun membru nu se potrivește filtrelor.": "No member matches the filters.", "Din profilurile membrilor": "From the member profiles", "Alții": "Others",
    "înainte": "before", "după": "after", "Editează pasul": "Edit the step", ", cu rol în 90 de zile": ", with a role in 90 days",
    "obiective în Club Success Plan": "goals in the Club Success Plan", "Situație financiară": "Financial position",
    "sold din registru": "balance from the ledger", "la Trezorier": "with the Treasurer", "Invitați noi": "New guests",
    "ultimele 30 de zile": "last 30 days", "Rată de conversie": "Conversion rate", "Rată de retenție": "Retention rate",
    "membri cu rol în 60 de zile": "members with a role in 60 days", "în onboarding": "in onboarding",
    "Discursuri susținute": "Speeches given", "din agende și istoric": "from agendas and history",
    "pe toate path-urile membrilor": "across all members' paths", "Roluri disponibile": "Roles available", "la ședința din": "at the meeting on",
    "de alocat mentor": "needing a mentor", "fără mentor": "no mentor", "Postări planificate": "Planned posts", "în content calendar": "in the content calendar",
    "așteaptă un ok": "waiting for an OK", "Invitați atrași": "Guests attracted", "din social media și site": "from social media and the site",
    "vizibil la VPM": "visible to the VPM", "Cotizații restante": "Overdue dues", "întârziate": "late", "Obiecte în inventar": "Items in inventory",
    "Pregătire ședință": "Meeting preparation", "Rezervări locație": "Venue bookings", "Necesar achiziții": "Purchases needed", "cumpărat": "bought",
    "ciornă": "draft", "în lucru, din": "in progress, of", "în 14 zile sau depășite": "within 14 days or overdue",
    "funcții discutate pentru mandatul următor": "positions discussed for the next term", "Recomandări": "Recommendations", "implementată": "implemented",
    "Adaugă obiectivele mandatului în Club Success Plan.": "Add the term's goals to the Club Success Plan.", "completă": "complete",
    "Din sheet": "From the sheet", "Așteaptă": "Waiting", "Checklist logistică ședință": "Meeting logistics checklist",
    "Decizii de urmărit": "Decisions to follow up", "de făcut": "to do", "Nicio decizie deschisă.": "No open decisions.", "Acasă": "Home",
    "Checklist logistică": "Logistics checklist", "Promovarea ședinței": "Meeting promotion", "Prezență și formulare": "Attendance and forms",
    "Cotizații": "Dues", "Invitați și follow-up": "Guests and follow-up", "Aprobări": "Approvals", "lipsește": "missing",
    "Adaugă obiective în Club Success Plan": "Add goals to the Club Success Plan",
    "Linkul se pune o singură dată, în Setări": "The link is set once, in Settings",
    "MyToast Președinte": "President's MyToast", "Management strategic și monitorizarea clubului": "Strategic management and club monitoring",
    "Adaugă obiectiv ": "Add goal", "Delegă task": "Delegate a task", "Planifică ședință de board": "Plan a board meeting", "Generează raport": "Generate a report",
    "Membri, roluri libere, prezență și evenimente": "Members, free roles, attendance and events", "Rapoarte și aprobări": "Reports and approvals",
    "Ce așteaptă aprobarea ta în MyToast-urile ofițerilor, apoi rapoartele lunare și de final de mandat": "What is waiting for your approval in the officers' MyToasts, then the monthly and end-of-term reports",
    "Cele 10 obiective DCP, realizat față de țintă": "The 10 DCP goals, achieved vs target", "Țintă": "Target",
    "Taskurile ofițerilor": "Officers' tasks", "Sarcinile fiecărui ofițer din board-ul de idei": "Each officer's tasks from the idea board",
    "Concursuri, traininguri și workshopuri": "Contests, trainings and workshops",
    "Club Success Plan: obiective, responsabili, termene și progres": "Club Success Plan: goals, owners, deadlines and progress",
    "în lucru": "in progress", "amânat": "postponed", "Ședințe de board": "Board meetings", "Agende, decizii și minute": "Agendas, decisions and minutes",
    "Link minută": "Minutes link", "Sugestii de la membri": "Suggestions from members", "Ce trimit membrii din „Parcursul meu”": "What members send from “My journey”",
    "De la": "From", "discutată": "discussed", "respinsă": "rejected",
    "Vice President Membership: recrutare, integrare și retenție": "Vice President Membership: recruitment, onboarding and retention",
    "Gestionează membrii": "Manage members", "Adaugă invitat": "Add a guest", "Înregistrează membru": "Register a member",
    "Programează follow-up": "Schedule a follow-up", "Inițiază onboarding": "Start onboarding", "înscris": "joined",
    "Membri, invitați, conversie și prezență": "Members, guests, conversion and attendance", "Etapele invitaților până devin membri": "Guests' stages until they join",
    "Bază de date invitați": "Guest database", "Contact, sursă, vizite și follow-up": "Contact, source, visits and follow-up",
    "Email sau telefon": "Email or phone", "De unde a aflat": "How they heard of us", "altă sursă": "other source", "Prima vizită": "First visit",
    "Membri noi și onboarding": "New members and onboarding",
    "Checklist de integrare. Un membru nou apare automat la Trezorier (cotizație) și la VPE (mentorat).": "Onboarding checklist. A new member appears automatically with the Treasurer (dues) and the VPE (mentoring).",
    "Data înscrierii": "Joining date", "Ice Breaker făcut": "Ice Breaker done", "Retenție": "Retention",
    "Membri fără niciun rol în ultimele 60 de zile": "Members with no role in the last 60 days", "Reînnoiri": "Renewals",
    "Statusul cotizațiilor, din MyToast-ul trezorierului": "Dues status, from the Treasurer's MyToast",
    "Motive de înscriere, de plecare și satisfacție": "Reasons for joining, leaving and satisfaction", "motiv înscriere": "reason for joining", "satisfacție": "satisfaction",
    "Campanii de recrutare": "Recruitment campaigns", "Obiective și rezultate": "Goals and results",
    "Vice President Education: educație și dezvoltarea membrilor": "Vice President Education: education and member development",
    "Creează agendă": "Create an agenda", "Asignează mentor": "Assign a mentor", "Actualizează Pathways": "Update Pathways", "Programează workshop": "Schedule a workshop",
    "Fiecare membru, cu path-ul și nivelul curent. Se corectează din Membri.": "Each member, with their current path and level. Corrected in Members.",
    "Cine pe cine mentorează. Membrii noi de la VPM apar aici automat.": "Who mentors whom. New members from the VPM appear here automatically.",
    "încheiat": "finished", "Agende și distribuirea rolurilor": "Agendas and role distribution", "Rolurile libere din următoarele ședințe": "Free roles in the coming meetings",
    "Discursurile declarate de membri, de confirmat": "Speeches declared by members, to confirm", "Cine a făcut cele mai multe roluri": "Who did the most roles",
    "Obiective educaționale": "Educational goals", "Planul individual de dezvoltare": "Individual development plan",
    "Participanți, eligibilitate și rezultate": "Participants, eligibility and results", "Calendar, traineri și materiale": "Calendar, trainers and materials",
    "Evaluări și formulare": "Evaluations and forms", "Formularele în Drive, rezultatele pe ședințe aici": "Forms in Drive, results by meeting here",
    "Vice President Public Relations: marketing, comunicare și imagine": "Vice President Public Relations: marketing, communication and image",
    "Adaugă postare": "Add a post", "Publică eveniment": "Publish an event", "Creează campanie": "Create a campaign",
    "Planul editorial pe canale": "Editorial plan by channel", "Campanii de promovare": "Promotion campaigns",
    "Obiective, buget, canale și rezultate": "Goals, budget, channels and results", "Articole, evenimente și pagini publice": "Articles, events and public pages",
    "Vizite pe site și formulare trimise": "Site visits and forms sent", "Fotografii, video și materiale grafice": "Photos, video and graphics",
    "Consimțământ media": "Media consent", "Logo, fonturi, culori și template-uri": "Logo, fonts, colours and templates",
    "Colaboratori, presă și sponsori": "Partners, press and sponsors",
    "Înregistrează plată": "Record a payment", "Adaugă cheltuială": "Add an expense", "Solicită aprobare": "Request approval",
    "Evidența financiară": "Financial records",
    "Fișierul complet: registru, buget, cotizații TMI, cheltuieli recurente, bugete de evenimente și sponsorizări": "The full file: ledger, budget, TMI dues, recurring expenses, event budgets and sponsorships",
    "Toate tranzacțiile clubului": "All club transactions", "Sumă": "Amount", "cotizații": "dues", "locație": "venue", "sponsorizări": "sponsorships",
    "Cotizații membri": "Member dues", "Sumă, termen și status. Membrul își vede statusul în „Parcursul meu”.": "Amount, due date and status. Members see their status in “My journey”.",
    "plătit": "paid", "Deconturi și solicitări": "Reimbursements and requests",
    "Cereri, aprobări și documente. Achizițiile cerute de Sergent apar aici.": "Requests, approvals and documents. Purchases requested by the Sergeant appear here.",
    "Sergeant at Arms: logistică și organizare": "Sergeant at Arms: logistics and organisation",
    "Adaugă obiect": "Add an item", "Solicită achiziție": "Request a purchase", "Rezervă locație": "Book a venue", "Raportează incident": "Report an incident",
    "Bifezi pașii pentru următoarea ședință": "Tick off the steps for the next meeting", "Pas": "Step",
    "Cheia sălii și accesul în clădire": "Room key and building access", "Steagul, standul și banner-ul": "Flag, stand and banner",
    "Lumini pentru cronometror": "Timer lights", "Ecusoane și agenda tipărită": "Name badges and printed agenda", "Clopoțelul și cronometrul": "Bell and stopwatch",
    "Formulare de feedback și buletine de vot": "Feedback forms and ballots", "Masa pentru invitați": "Guest table",
    "Materialele strânse în cutie": "Materials packed in the box", "Sala lăsată în ordine": "Room left tidy", "Lucrurile uitate notate la incidente": "Forgotten items logged as incidents",
    "Inventar": "Inventory", "Obiect, cantitate, stare și locație": "Item, quantity, condition and location", "Obiect": "Item", "Cantitate": "Quantity", "Stare": "Condition",
    "bună": "good", "uzată": "worn", "defectă": "broken", "Unde e": "Where it is", "Împrumuturi": "Loans", "Cine are echipamentele clubului": "Who has the club's equipment",
    "La cine": "With whom", "De când": "Since", "Locații": "Venues", "Rezervări, capacitate și echipamente": "Bookings, capacity and equipment", "Locație": "Venue",
    "Stocuri și necesar": "Stock and needs", "Solicitări de achiziții": "Purchase requests", "Fiecare cerere ajunge automat la Trezorier, la deconturi": "Each request goes automatically to the Treasurer, under reimbursements",
    "Ce trebuie cumpărat": "What needs buying", "Sumă estimată": "Estimated amount", "De ce": "Why", "Logistică evenimente": "Event logistics",
    "Necesarul pentru concursuri și workshopuri": "What contests and workshops need", "de pregătit": "to prepare", "pregătit": "ready",
    "Incidente": "Incidents", "Echipamente defecte și obiecte pierdute": "Broken equipment and lost items", "Ce s-a întâmplat": "What happened",
    "Administrare, documentație și evidență oficială": "Administration, documentation and official records",
    "Creează minută": "Create minutes", "Înregistrează decizie": "Record a decision", "Încarcă document": "Upload a document", "Înregistrează prezență": "Record attendance",
    "Minute": "Minutes", "Redactare, aprobare și arhivare": "Drafting, approval and archiving", "adunare generală": "general assembly",
    "Decizii": "Decisions", "Fiecare decizie cu responsabil devine automat card în board-ul de idei": "Each decision with an owner becomes a card on the idea board automatically",
    "Cardurile deschise din board-ul de idei, grupate pe rol": "Open cards from the idea board, grouped by role",
    "Prezență": "Attendance", "Participarea la ședințe. VPM vede cifrele în statistici.": "Meeting attendance. The VPM sees the figures in statistics.",
    "Membri prezenți": "Members present", "Documente": "Documents", "Regulamente, statut și formulare": "Rules, bylaws and forms", "cod de conduită": "code of conduct",
    "Componența boardului, pe mandate": "Board members, by term", "Alegeri": "Elections", "Candidați și rezultate": "Candidates and results",
    "Istoric": "History", "Evenimente și momente importante": "Events and important moments", "Corespondență": "Correspondence",
    "Comunicări oficiale primite și trimise": "Official communications received and sent", "Arhivă": "Archive", "Documente organizate pe mandate": "Documents organised by term",
    "Immediate Past President: continuitate, consultanță și succesiune": "Immediate Past President: continuity, guidance and succession",
    "IPP vede MyToast-urile celorlalți ofițeri în mod consultativ, fără drept de modificare.": "The IPP sees the other officers' MyToasts in an advisory role, without editing rights.",
    "Adaugă recomandare": "Add a recommendation", "propusă": "proposed", "Actualizează handover": "Update handover", "Înregistrează lecție învățată": "Record a lesson learned",
    "Handover": "Handover", "Checklist de predare și primire pentru fiecare funcție": "Handover checklist for each position", "Ce se predă": "What is handed over",
    "Recomandări strategice": "Strategic recommendations", "acceptată": "accepted", "Lecții învățate": "Lessons learned",
    "Ce a funcționat și ce trebuie îmbunătățit": "What worked and what needs improving", "Lecția": "The lesson", "a funcționat": "worked", "de îmbunătățit": "to improve",
    "Sprijin pentru echipa actuală": "Support for the current team", "Pregătirea tranziției către mandatul următor": "Preparing the handover to the next term",
    "Pregătire": "Preparation", "de discutat": "to discuss", "în pregătire": "in preparation", "Obiective, rezultate și rapoarte anterioare": "Previous goals, results and reports",
    "Tradițiile clubului": "Club traditions", "Evenimente recurente și bune practici": "Recurring events and good practice", "Tradiție": "Tradition",
    "Progresul obiectivelor din Club Success Plan": "Progress on the Club Success Plan goals", "toți ofițerii": "all officers", "de verificat": "to check",

    /* ── Server messages ── */
    "Nu ești logat.": "You are not signed in.", "Sesiunea nu mai este validă. Intră din nou.": "Your session is no longer valid. Sign in again.",
    "Scrie o adresă de email validă.": "Enter a valid email address.",
    "Ți-am trimis deja coduri. Verifică emailul sau încearcă peste 15 minute.": "We already sent you codes. Check your email or try again in 15 minutes.",
    "Prea multe încercări. Cere un cod nou.": "Too many attempts. Ask for a new code.", "Prea multe cereri. Mai încearcă peste 15 minute.": "Too many requests. Try again in 15 minutes.",
    "Nu te mai găsim în lista clubului.": "We can no longer find you in the club list.",
    "Alege una dintre ședințele următoare.": "Pick one of the coming meetings.", "Rol necunoscut.": "Unknown role.", "Doar pentru admin.": "Admins only.",
    "Poți retrage doar cererile tale.": "You can only withdraw your own requests.", "Poți elibera doar rolurile tale.": "You can only free up your own roles.",
    "Poți modifica doar discursurile tale.": "You can only edit your own speeches.", "Poza e prea mare.": "The photo is too large.",
    "Scrie sugestia ta.": "Write your suggestion.", "Scrie notița.": "Write the note.", "Lipsește numele.": "The name is missing.",
    "Doar VPE asignează roluri.": "Only the VPE assigns roles.", "Doar VPE aprobă rolurile.": "Only the VPE approves roles.",
    "Doar ofițerii pot modifica statisticile.": "Only officers can edit the statistics.", "Doar ofițerii văd lista membrilor.": "Only officers see the member list.",
    "Codul nu e bun sau a expirat.": "The code is wrong or has expired.",

    /* ── More ── */
    "azi 🎂": "today 🎂", "+ Adaugă": "+ Add", "notă": "note", "acum": "just now",
    "Încă 2 membri Level 2": "2 more members at Level 2", "Level 4, Path Completion sau DTM: 1 membru": "Level 4, Path Completion or DTM: 1 member",
    "Încă 1 membru Level 4+": "1 more member at Level 4+", "Încă 4 membri noi": "4 more new members",
    "Training ofițeri: 4 în fiecare rundă": "Officer training: 4 in each round", "Cotizații și raportul de ofițeri la timp": "Dues and officer list on time",
    "Pe lângă obiective: minimum 20 de membri sau +5 membri noi net la final de an. Acum:": "Besides the goals: at least 20 members or +5 net new members at year end. Now:",
    "Orice ofițer poate importa fișierul Excel sau CSV cu lista de membri (coloanele Nume, Zile naștere, De când este în club, E-mail, Mentor, Cale educațională). Fișierul se citește aici, în browser.": "Any officer can import the Excel or CSV file with the member list (columns Nume, Zile naștere, De când este în club, E-mail, Mentor, Cale educațională). The file is read here, in the browser.",
    "Se acordă pentru cel mai bun discurs al serii, ținut în fața membrilor și invitaților clubului.": "Awarded for the best speech of the evening, given before the club's members and guests.",
    "Variația totală însumează schimbările pentru participanți, invitați, discursuri pregătite și improvizate, calitate și durată.": "The trend is the average change in participants, guests, prepared and impromptu speeches, quality and length.",
    "MyToast, înscriere la roluri, formulare, calendar și „Parcursul meu”, unde își vede doar datele proprii. Diplomele le fac doar Președintele, VPE și VPM.": "MyToast, role sign-up, forms, calendar and “My journey”, where they see only their own data. Only the President, VPE and VPM make certificates.",
    "Membrii comitetului: board de idei, membri, setări, agenda maker, rezultatele formularelor. Fiecare își modifică MyToast-ul funcției și le vede pe ale celorlalți fără drept de modificare. Banii, contactele invitaților și acordurile media le văd doar titularul, Președintele și adminii.": "Committee members: idea board, members, settings, agenda maker, form results. Each edits their own position's MyToast and sees the others' without editing rights. Money, guest contacts and media consents are seen only by the owner, the President and admins.",
  };

  // Texts with a value inside: [pattern on the whole text, replacement]
  var P = [
    [/^Activ (.+)$/, function (m, r) { return 'Active ' + window.TM_TR(r); }], [/^acum (\d+) zile$/, '$1 days ago'],
    [/^conectat din (.+)$/, 'signed in since $1'], [/^Dispozitive: (.+)$/, function (m, n) { return 'Devices: ' + window.TM_TR(n); }],
    [/^Deconectezi toate dispozitivele lui (.+)\?$/, function (m, n) { return 'Sign out all of ' + window.TM_TR(n) + "'s devices?"; }], [/^(\d+) dispozitive deconectate\.$/, '$1 devices signed out.'],
    [/^(O persoană|(\d+) persoane), (un dispozitiv|(\d+) dispozitive)$/, function (m, a, n, b, d) { return (n ? n + ' people' : 'One person') + ', ' + (d ? d + ' devices' : 'one device'); }],
    [/^Dacă (\S+) e în lista clubului, ți-am trimis un cod\. Verifică și folderul Spam\.$/, 'If $1 is on the club list, we sent you a code. Check your Spam folder too.'],
    [/^Vorbitor (\d+)$/, 'Speaker $1'], [/^Evaluator (\d+)$/, 'Evaluator $1'], [/^Discursul (\d+)$/, 'Speech $1'],
    [/^(.+) e în agenda din (.+), (.+)\.$/, function (m, n, d, l) { return n + ' is in the agenda for ' + d + ', ' + window.TM_TR(l) + '.'; }],
    [/^Rolul e deja luat de (.+)\. Eliberează-l întâi\.$/, 'The role is already taken by $1. Free it first.'],
    [/^Rolul e deja luat de (.+)\.$/, 'The role is already taken by $1.'],
    [/^(.+) a cerut deja rolul; așteaptă aprobarea VPE\.$/, '$1 has already asked for the role; waiting for the VPE.'],
    [/^Îl scoți pe (.+) din rol\? Rolul devine liber în agendă\.$/, 'Take $1 off the role? The role becomes free in the agenda.'],
    [/^Scoate-l pe (.+) din rol$/, 'Take $1 off the role'], [/^Respinge cererea lui (.+)$/, "Reject $1's request"],
    [/^Deschide profilul: (.+)$/, 'Open the profile: $1'],
    [/^nivelul (\d)$/, 'level $1'], [/^· nivelul (\d)$/, '· level $1'], [/^nivelul (\d) din 5$/, 'level $1 of 5'],
    [/^test ca (.+)$/, 'testing as $1'], [/^eu \((.+)\)$/, 'me ($1)'],
    [/^Lista e salvată: (\d+) membri\.$/, 'List saved: $1 members.'],
    [/^Total: (\d+) roluri · (\d+) (discurs|discursuri)$/, function (m, a, b) { return 'Total: ' + a + ' roles · ' + b + (b === '1' ? ' speech' : ' speeches'); }],
    [/^total: (\d+) roluri, (\d+) (discurs|discursuri)$/, function (m, a, b) { return 'total: ' + a + ' roles, ' + b + (b === '1' ? ' speech' : ' speeches'); }],
    [/^(\d+) (ședință|ședințe)$/, function (m, n) { return n + (n === '1' ? ' meeting' : ' meetings'); }],
    [/^(\d+) (discurs|discursuri)$/, function (m, n) { return n + (n === '1' ? ' speech' : ' speeches'); }],
    [/^(\d+) (rol|roluri)$/, function (m, n) { return n + (n === '1' ? ' role' : ' roles'); }],
    [/^Toți \((\d+)\)$/, 'All ($1)'], [/^acum (\d+) min$/, '$1 min ago'], [/^acum (\d+) h$/, '$1 h ago'],
    [/^(\d+) membri în fișier: (\d+) actualizați, (\d+) noi\. Lista finală: (\d+) membri\.$/, '$1 members in the file: $2 updated, $3 new. Final list: $4 members.'],
    [/^(.+) \| MyToast$/, function (m, a) { return tr(a) + ' | MyToast'; }],
  ];

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function one(s) {
    if (Object.prototype.hasOwnProperty.call(D, s)) return D[s];
    for (var i = 0; i < P.length; i++) if (P[i][0].test(s)) return s.replace(P[i][0], P[i][1]);
    var m = /^([+\-−]?[\d.,:]+%?)\s+(.+)$/.exec(s);            // "63 roluri", "3 cereri așteaptă"
    if (m && Object.prototype.hasOwnProperty.call(D, m[2])) return m[1] + ' ' + D[m[2]];
    m = /^(.+?)\s*([:.,;!?…]+)$/.exec(s);                      // "Cotizație:" → "Dues:"
    if (m && Object.prototype.hasOwnProperty.call(D, m[1])) return D[m[1]] + m[2];
    return null;
  }
  function tr(s) {
    if (!s || !/[a-zA-ZăâîșțĂÂÎȘȚ]/.test(s)) return null;
    var core = s.replace(/\s+/g, ' ').trim();
    var r = one(core);
    if (r == null && core.indexOf(' · ') > 0) {                // "MyToast de rol · VPE"
      var hit = false, parts = core.split(' · ').map(function (p) { var x = one(p); if (x != null) hit = true; return x != null ? x : p; });
      if (hit) r = parts.join(' · ');
    }
    if (r == null) return null;
    return /^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0];
  }
  window.TM_TR = function (s) { var x = tr(s); return x == null ? s : x; };

  function attrs(el) {
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent);   // the value stays Romanian
    ['placeholder', 'aria-label', 'title', 'label'].forEach(function (a) {
      if (a === 'label' && el.tagName !== 'OPTGROUP') return;
      var v = el.getAttribute(a);
      if (v) { var x = tr(v); if (x != null && x !== v) el.setAttribute(a, x); }
    });
  }
  function text(n) {
    var p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-no-tr],[contenteditable="true"]'))) return;
    var x = tr(n.nodeValue);
    if (x != null && x !== n.nodeValue) n.nodeValue = x;
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName] || (root.closest && root.closest('[data-no-tr]'))) return;
    attrs(root);
    root.querySelectorAll('*').forEach(attrs);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(text);
  }
  // Translated in the same task as the change, before the browser paints (no flash of Romanian)
  var mo = new MutationObserver(function (records) {
    mo.disconnect();
    records.forEach(function (r) {
      if (r.type === 'characterData') text(r.target);
      else if (r.type === 'attributes') attrs(r.target);
      else r.addedNodes.forEach(walk);
    });
    watch();
  });
  function watch() { mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] }); }
  // Dialogs from confirm() and alert() too
  var c0 = window.confirm, a0 = window.alert;
  window.confirm = function (m) { return c0.call(window, window.TM_TR(String(m))); };
  window.alert = function (m) { return a0.call(window, window.TM_TR(String(m))); };
  walk(document.documentElement);
  if (document.title) { var tt = tr(document.title); if (tt) document.title = tt; }
  watch();
})();
