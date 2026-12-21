/* Officer dashboards: one per club position. Shared by the browser (window.TM_ROLES) and /api/dash (require).
 *
 * Each dashboard has sections. A section is either
 *   a list   { key, t, d, f: [[field, label, type, options]], cols?, priv?, seed? }
 *   a link   { key, t, d, link, w? }            opens another page of the dashboard or /admin
 *   a widget { key, t, d, w }                   computed from data the club already has
 * Any section can also carry drive: '<key>', a button to a Drive folder or file. The links live in Setări
 * (one list, LINKS below), so a folder moved in Drive is changed once for every dashboard.
 * Field types: t text, l long text, d date, h time (HH:MM), n member name, num number, m money (lei), s select (options).
 * priv: only the owner, the President and admins see the section (money, guests' contacts, consents).
 * A list whose fields include "status" shows it as a coloured pill; "de aprobat" goes to the President's approvals.
 * Quick actions: [label, section, preset fields] or [label, '#route'].
 */
(function (root) {
  'use strict';
  var PATHS = ['Dynamic Leadership', 'Engaging Humor', 'Motivational Strategies', 'Persuasive Influence', 'Presentation Mastery', 'Visionary Communication'];
  var POS = ['pres', 'vpe', 'vpm', 'vppr', 'treas', 'sec', 'saa', 'ipp'];
  var POS_SHORT = { pres: 'Președinte', vpe: 'VPE', vpm: 'VPM', vppr: 'VPPR', treas: 'Trezorier', sec: 'Secretar', saa: 'Sergent', ipp: 'IPP' };

  // The 10 DCP goals, as the club writes them, with their targets. DCP_OLD: the earlier wording, renamed
  // when read so the President's saved progress keeps its numbers (api/dash.js, withSeeds).
  var DCP_GOALS = [
    ['4 membri finalizează Nivelul 1 în Pathways', 4],
    ['2 membri finalizează Nivelul 2 în Pathways', 2],
    ['Alți 2 membri finalizează Nivelul 2 în Pathways', 2],
    ['2 membri finalizează Nivelul 3 în Pathways', 2],
    ['1 membru finalizează Nivelul 4, Nivelul 5 sau DTM', 1],
    ['Încă 1 membru finalizează Nivelul 4, Nivelul 5 sau DTM', 1],
    ['4 membri noi înscriși în anul respectiv', 4],
    ['Încă 4 membri noi înscriși (total 8 membri noi)', 4],
    ['Minim 4 ofițeri participă la ambele runde de training (vară: iunie–august și iarnă: noiembrie–februarie)', 4],
    ['Lista ofițerilor depusă la timp (până la 30 iunie) și plățile de cotizație (octombrie și aprilie) achitate la timp (minim 8 membri)', 1],
  ];
  var DCP_OLD = ['Level 1: 4 membri', 'Level 2: 2 membri', 'Încă 2 membri Level 2', 'Level 3: 2 membri', 'Level 4, Path Completion sau DTM: 1 membru', 'Încă 1 membru Level 4+', '4 membri noi', 'Încă 4 membri noi', 'Training ofițeri: 4 în fiecare rundă', 'Cotizații și raportul de ofițeri la timp'];
  var D = {};
  D.pres = {
    t: 'MyToast Președinte', d: 'Management strategic și monitorizarea clubului',
    // sigHome: the objectives picture shows on Acasă only; on the dashboard it is the "Obiectivele mandatului" section
    sigHome: 1,
    quick: [['Adaugă obiectiv', 'obiective'], ['Delegă task', '#board'], ['Programează ședință de board', '@sedinta'], ['Generează raport', 'rapoarte']],
    s: [
      { key: 'kpi', w: 'clubStats', t: 'Statistici club', d: 'Membri, roluri libere, prezență și evenimente' },
      { key: 'rapoarte', w: 'approvals', t: 'Rapoarte și aprobări', d: 'Ce așteaptă aprobarea ta în MyToast-urile ofițerilor, apoi rapoartele lunare și de final de mandat',
        f: [['titlu', 'Raport', 't'], ['perioada', 'Perioada', 't'], ['link', 'Link', 't'], ['note', 'Note', 'l']] },
      { key: 'dcp', t: 'Distinguished Club Program', d: 'Cele 10 obiective DCP, realizat față de țintă',
        f: [['obiectiv', 'Obiectiv DCP', 't'], ['realizat', 'Realizat', 'num'], ['tinta', 'Țintă', 'num'], ['note', 'Note', 'l']], cols: ['obiectiv', 'realizat', 'tinta'],
        seed: DCP_GOALS.map(function (x) { return { obiectiv: x[0], realizat: '0', tinta: String(x[1]) }; }) },
      { key: 'board', link: '#board', w: 'boardByOwner', t: 'Taskurile ofițerilor', d: 'Sarcinile fiecărui ofițer din board-ul de idei' },
      { key: 'calendar', link: '#calendar', w: 'events', t: 'Calendar strategic', d: 'Concursuri, traininguri și workshopuri' },
      { key: 'obiective', w: 'mandate', drive: 'actionPlan', t: 'Obiectivele mandatului', d: 'Club Success Plan: obiective, responsabili, termene și progres',
        f: [['titlu', 'Obiectiv', 't'], ['resp', 'Responsabil', 'n'], ['termen', 'Termen', 'd'], ['progres', 'Progres %', 'num'], ['status', 'Status', 's', ['planificat', 'în lucru', 'atins', 'amânat']]] },
      // The next one (not cancelled) is the one the officers prepare for (api/dash.js, prepView)
      { key: 'sedinte', t: 'Ședințe de board', d: 'Când, unde, agenda, decizii și minute. Următoarea e cea pentru care ofițerii trimit subiecte.',
        f: [['data', 'Data', 'd'], ['ora', 'Ora', 'h'], ['format', 'Format', 's', ['fizic', 'online', 'hibrid']], ['loc', 'Locație', 't'], ['link', 'Link online (Meet, Zoom)', 't'],
          ['status', 'Status', 's', ['planificată', 'ținută', 'anulată']], ['agenda', 'Agenda', 'l'], ['decizii', 'Decizii', 'l'], ['pv', 'Link minută', 't']],
        cols: ['data', 'ora', 'format', 'status'] },
      { key: 'sugestii', t: 'Sugestii de la membri', d: 'Ce trimit membrii din „Parcursul meu”',
        f: [['text', 'Sugestie', 'l'], ['de_la', 'De la', 't'], ['status', 'Status', 's', ['nouă', 'discutată', 'implementată', 'respinsă']]], cols: ['text', 'de_la', 'status'] },
    ],
  };
  D.vpm = {
    t: 'MyToast VPM', d: 'Vice President Membership: recrutare, integrare și retenție',
    quick: [['Gestionează membrii', '#membri'], ['Adaugă invitat', 'invitati'], ['Înregistrează membru', 'noi'], ['Programează follow-up', 'invitati', { etapa: 'a venit' }], ['Inițiază onboarding', 'noi', { status: 'înscris' }]],
    s: [
      { key: 'kpi', w: 'memberStats', t: 'Statistici', d: 'Membri, invitați, conversie și prezență' },
      { key: 'funnel', w: 'funnel', t: 'Membership funnel', d: 'Etapele invitaților până devin membri' },
      { key: 'invitati', t: 'Bază de date invitați', d: 'Contact, sursă, vizite și follow-up', priv: 1,
        f: [['nume', 'Nume', 't'], ['contact', 'Email sau telefon', 't'], ['sursa', 'De unde a aflat', 's', ['Facebook', 'Instagram', 'LinkedIn', 'site', 'prieten', 'eveniment', 'altă sursă']], ['vizita', 'Prima vizită', 'd'], ['vizite', 'Vizite', 'num'], ['etapa', 'Etapa', 's', ['invitat', 'a venit', 'a revenit', 'interesat', 'membru', 'pierdut']], ['followup', 'Follow-up', 'd'], ['note', 'Note', 'l']],
        cols: ['nume', 'etapa', 'followup'] },
      { key: 'noi', t: 'Membri noi și onboarding', d: 'Checklist de integrare. Un membru nou apare automat la Trezorier (cotizație) și la VPE (mentorat).',
        f: [['nume', 'Nume', 't'], ['inscris', 'Data înscrierii', 'd'], ['mentor', 'Mentor', 'n'], ['status', 'Pas', 's', ['înscris', 'kit primit', 'mentor alocat', 'Ice Breaker făcut', 'integrat']], ['note', 'Note', 'l']],
        cols: ['nume', 'inscris', 'status'] },
      { key: 'retentie', w: 'inactive', t: 'Retenție', d: 'Membri fără niciun rol în ultimele 60 de zile' },
      { key: 'reinnoiri', w: 'renewals', t: 'Reînnoiri', d: 'Statusul cotizațiilor, din MyToast-ul trezorierului' },
      { key: 'feedback', t: 'Feedback', d: 'Motive de înscriere, de plecare și satisfacție',
        f: [['nume', 'Cine', 't'], ['tip', 'Tip', 's', ['motiv înscriere', 'motiv plecare', 'satisfacție']], ['note', 'Ce a spus', 'l']] },
      { key: 'campanii', t: 'Campanii de recrutare', d: 'Obiective și rezultate',
        f: [['nume', 'Campanie', 't'], ['perioada', 'Perioada', 't'], ['obiectiv', 'Obiectiv', 't'], ['rezultat', 'Rezultat', 'l']] },
    ],
  };
  D.vpe = {
    t: 'MyToast VPE', d: 'Vice President Education: educație și dezvoltarea membrilor',
    quick: [['Creează agendă', '/admin/agenda'], ['Atribuie mentor', 'mentorat'], ['Actualizează Pathways', '#membri'], ['Programează workshop', '#calendar/nou']],
    s: [
      { key: 'pathways', link: '#membri', w: 'pathRoster', t: 'Pathways tracker', d: 'Fiecare membru, cu path-ul și nivelul curent. Se corectează din Membri.' },
      { key: 'mentorat', w: 'mentorPairs', t: 'Perechi mentor/mentee', d: 'Cine pe cine mentorează. Membrii noi de la VPM apar aici automat.',
        f: [['mentor', 'Mentor', 'n'], ['mentee', 'Mentee', 'n'], ['obiective', 'Obiective', 'l'], ['status', 'Status', 's', ['de alocat mentor', 'activ', 'încheiat']]],
        cols: ['mentor', 'mentee', 'status'], all: 1, sort: 'mentor' },
      { key: 'agende', link: '/admin/agenda', w: 'openRoles', t: 'Agende și distribuirea rolurilor', d: 'Rolurile libere din următoarele ședințe' },
      { key: 'discursuri', w: 'speechQueue', t: 'Speech tracker', d: 'Discursurile declarate de membri, de confirmat' },
      { key: 'roluri', link: '#home', w: 'roleLeaders', t: 'Role tracker', d: 'Cine a făcut cele mai multe roluri' },
      { key: 'obiective', t: 'Obiective educaționale', d: 'Planul individual de dezvoltare',
        f: [['membru', 'Membru', 'n'], ['obiectiv', 'Obiectiv', 't'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['planificat', 'în lucru', 'atins']]] },
      { key: 'concursuri', drive: 'concursuri', t: 'Concursuri', d: 'Participanți, eligibilitate și rezultate' },
      { key: 'workshopuri', drive: 'workshopuri', t: 'Workshopuri', d: 'Calendar, traineri și materiale' },
      { key: 'evaluari', link: '#formulare', linkT: 'Rezultate', drive: 'formulare', t: 'Evaluări și formulare', d: 'Formularele în Drive, rezultatele pe ședințe aici' },
    ],
  };
  D.vppr = {
    t: 'MyToast VPPR', d: 'Vice President Public Relations: marketing, comunicare și imagine',
    quick: [['Adaugă postare', 'content'], ['Publică eveniment', '#calendar/nou'], ['Creează campanie', 'campanii']],
    s: [
      { key: 'pipeline', w: 'contentPipeline', t: 'Content pipeline', d: 'Idee, redactare, design, aprobare, publicare' },
      { key: 'content', t: 'Content calendar', d: 'Planul editorial pe canale',
        f: [['titlu', 'Postare', 't'], ['canal', 'Canal', 's', ['Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'site', 'email']], ['data', 'Data', 'd'], ['etapa', 'Etapa', 's', ['idee', 'redactare', 'design', 'aprobare', 'publicat']], ['resp', 'Responsabil', 'n'], ['note', 'Note', 'l']],
        cols: ['titlu', 'canal', 'data', 'etapa'] },
      { key: 'campanii', t: 'Campanii de promovare', d: 'Obiective, buget, canale și rezultate',
        f: [['nume', 'Campanie', 't'], ['canale', 'Canale', 't'], ['buget', 'Buget', 'm'], ['perioada', 'Perioada', 't'], ['rezultate', 'Rezultate', 'l']] },
      { key: 'site', link: '#blog', t: 'Administrare site', d: 'Articole, evenimente și pagini publice' },
      { key: 'analytics', link: '/admin/stats', t: 'Analytics', d: 'Vizite pe site și formulare trimise' },
      { key: 'media', drive: 'media', t: 'Media library', d: 'Fotografii, video și materiale grafice' },
      { key: 'consimtamant', drive: 'consimtamant', t: 'Consimțământ media', d: 'Acordurile pentru folosirea imaginilor' },
      { key: 'brand', drive: 'brand', t: 'Brand kit', d: 'Logo, fonturi, culori și template-uri' },
      { key: 'parteneri', drive: 'parteneri', t: 'Parteneriate', d: 'Colaboratori, presă și sponsori' },
    ],
  };
  D.treas = {
    t: 'MyToast Trezorier', d: 'Management financiar',
    quick: [['Înregistrează plată', 'registru', { tip: 'venit' }], ['Adaugă cheltuială', 'registru', { tip: 'cheltuială' }], ['Solicită aprobare', 'deconturi', { status: 'de aprobat' }], ['Generează raport', '@csv:registru']],
    s: [
      { key: 'evidenta', drive: 'finante', t: 'Evidența financiară', d: 'Fișierul complet: registru, buget, cotizații TMI, cheltuieli recurente, bugete de evenimente și sponsorizări' },
      { key: 'registru', t: 'Registru financiar', d: 'Toate tranzacțiile clubului', priv: 1,
        f: [['data', 'Data', 'd'], ['descriere', 'Descriere', 't'], ['tip', 'Tip', 's', ['venit', 'cheltuială']], ['suma', 'Sumă', 'm'], ['categorie', 'Categorie', 's', ['cotizații', 'TMI', 'locație', 'materiale', 'evenimente', 'sponsorizări', 'altele']], ['document', 'Document', 't']],
        cols: ['data', 'descriere', 'tip', 'suma'] },
      { key: 'cotizatii', t: 'Cotizații membri', d: 'Sumă, termen și status. Membrul își vede statusul în „Parcursul meu”.', priv: 1,
        f: [['membru', 'Membru', 'n'], ['perioada', 'Perioada', 't'], ['suma', 'Sumă', 'm'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['de plătit', 'plătit', 'întârziat', 'scutit']]],
        cols: ['membru', 'termen', 'status'] },
      { key: 'deconturi', t: 'Deconturi și solicitări', d: 'Cereri, aprobări și documente. Achizițiile cerute de Sergent apar aici.', priv: 1,
        f: [['solicitant', 'Solicitant', 'n'], ['ce', 'Pentru ce', 't'], ['suma', 'Sumă', 'm'], ['status', 'Status', 's', ['de aprobat', 'aprobat', 'respins', 'plătit']], ['document', 'Document', 't']],
        cols: ['solicitant', 'ce', 'suma', 'status'] },
    ],
  };
  D.saa = {
    t: 'MyToast Sergent', d: 'Sergeant at Arms: logistică și organizare',
    quick: [['Adaugă obiect', 'inventar'], ['Solicită achiziție', 'achizitii', { status: 'de aprobat' }], ['Rezervă locație', 'locatii'], ['Raportează incident', 'incidente', { status: 'deschis' }]],
    s: [
      { key: 'checklist', w: 'checklist', t: 'Checklist logistică ședință', d: 'Bifezi pașii pentru următoarea ședință',
        f: [['pas', 'Pas', 't'], ['cand', 'Când', 's', ['înainte', 'după']]], cols: ['pas', 'cand'],
        seed: [['Cheia sălii și accesul în clădire', 'înainte'], ['Steagul, standul și banner-ul', 'înainte'], ['Lumini pentru cronometror', 'înainte'], ['Ecusoane și agenda tipărită', 'înainte'], ['Clopoțelul și cronometrul', 'înainte'], ['Formulare de feedback și buletine de vot', 'înainte'], ['Masa pentru invitați', 'înainte'], ['Materialele strânse în cutie', 'după'], ['Sala lăsată în ordine', 'după'], ['Lucrurile uitate notate la incidente', 'după']].map(function (x) { return { pas: x[0], cand: x[1] }; }) },
      { key: 'inventar', t: 'Inventar', d: 'Obiect, cantitate, stare și locație',
        f: [['obiect', 'Obiect', 't'], ['cantitate', 'Cantitate', 'num'], ['stare', 'Stare', 's', ['bună', 'uzată', 'defectă']], ['locatie', 'Unde e', 't']] },
      { key: 'imprumuturi', t: 'Împrumuturi', d: 'Cine are echipamentele clubului',
        f: [['obiect', 'Obiect', 't'], ['cine', 'La cine', 'n'], ['din', 'De când', 'd'], ['retur', 'Retur', 'd']] },
      { key: 'locatii', t: 'Locații', d: 'Rezervări, capacitate și echipamente',
        f: [['nume', 'Locație', 't'], ['capacitate', 'Capacitate', 'num'], ['rezervare', 'Rezervare pentru', 'd'], ['echipamente', 'Echipamente', 't'], ['contact', 'Contact', 't']], cols: ['nume', 'rezervare', 'capacitate'] },
      { key: 'consumabile', t: 'Consumabile', d: 'Stocuri și necesar',
        f: [['articol', 'Articol', 't'], ['stoc', 'Stoc', 'num'], ['necesar', 'Necesar', 'num']] },
      { key: 'achizitii', t: 'Solicitări de achiziții', d: 'Fiecare cerere ajunge automat la Trezorier, la deconturi',
        f: [['ce', 'Ce trebuie cumpărat', 't'], ['suma', 'Sumă estimată', 'm'], ['motiv', 'De ce', 'l'], ['status', 'Status', 's', ['de aprobat', 'aprobat', 'respins', 'cumpărat']]], cols: ['ce', 'suma', 'status'] },
      { key: 'logistica', t: 'Logistică evenimente', d: 'Necesarul pentru concursuri și workshopuri',
        f: [['eveniment', 'Eveniment', 't'], ['data', 'Data', 'd'], ['necesar', 'Necesar', 'l'], ['status', 'Status', 's', ['de pregătit', 'pregătit']]] },
      { key: 'incidente', t: 'Incidente', d: 'Echipamente defecte și obiecte pierdute',
        f: [['ce', 'Ce s-a întâmplat', 't'], ['data', 'Data', 'd'], ['status', 'Status', 's', ['deschis', 'rezolvat']]] },
    ],
  };
  D.sec = {
    t: 'MyToast Secretar', d: 'Administrare, documentație și evidență oficială',
    quick: [['Programează ședință de board', '@sedinta'], ['Creează minută', 'pv', { status: 'ciornă' }], ['Înregistrează decizie', 'decizii', { status: 'de făcut' }], ['Încarcă document', 'documente'], ['Înregistrează prezență', 'prezenta']],
    s: [
      { key: 'subiecte', w: 'boardPrepAll', t: 'Subiecte pentru ședința de board', d: 'Ce au trimis ofițerii: subiectele de discutat și update-ul la taskuri. Fiecare primește un email cu 3 zile înainte, iar tu, în ziua dinainte, totul adunat.' },
      { key: 'pv', t: 'Minute', d: 'Redactare, aprobare și arhivare',
        f: [['data', 'Data', 'd'], ['tip', 'Ședința', 's', ['board', 'club', 'adunare generală']], ['link', 'Link document', 't'], ['status', 'Status', 's', ['ciornă', 'aprobat', 'trimis']]] },
      { key: 'decizii', t: 'Registrul deciziilor', d: 'Fiecare decizie cu responsabil devine automat card în board-ul de idei',
        f: [['decizie', 'Decizie', 't'], ['data', 'Data', 'd'], ['resp', 'Responsabil', 'n'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['de făcut', 'în lucru', 'gata']]], cols: ['decizie', 'resp', 'status'] },
      { key: 'taskuri', link: '#board', w: 'tasksByRole', t: 'Taskurile ofițerilor', d: 'Cardurile deschise din board-ul de idei, grupate pe rol' },
      { key: 'prezenta', t: 'Prezență', d: 'Participarea la ședințe. VPM vede cifrele în statistici.',
        f: [['data', 'Ședința', 'd'], ['membri', 'Membri prezenți', 'num'], ['invitati', 'Invitați', 'num'], ['note', 'Note', 'l']], cols: ['data', 'membri', 'invitati'] },
      { key: 'documente', t: 'Documente oficiale', d: 'Regulamente, statut și formulare',
        f: [['titlu', 'Document', 't'], ['tip', 'Tip', 's', ['statut', 'regulament', 'cod de conduită', 'ghid', 'formular', 'altul']], ['link', 'Link', 't']] },
      { key: 'mandate', t: 'Registrul mandatelor', d: 'Componența boardului, pe mandate',
        f: [['mandat', 'Mandat', 't'], ['functie', 'Funcție', 't'], ['persoana', 'Persoana', 'n']], seed: 'board' },
      { key: 'alegeri', t: 'Alegeri', d: 'Candidați și rezultate',
        f: [['data', 'Data', 'd'], ['functie', 'Funcție', 't'], ['candidat', 'Candidat', 'n'], ['rezultat', 'Rezultat', 's', ['ales', 'neales']]] },
      { key: 'istoric', t: 'Istoricul clubului', d: 'Evenimente și momente importante',
        f: [['data', 'Data', 'd'], ['eveniment', 'Ce s-a întâmplat', 't'], ['note', 'Note', 'l']] },
      { key: 'corespondenta', drive: 'corespondenta', t: 'Corespondență', d: 'Comunicări oficiale primite și trimise' },
      { key: 'arhiva', drive: 'arhiva', t: 'Arhivă', d: 'Documente organizate pe mandate' },
    ],
  };
  D.ipp = {
    t: 'MyToast IPP', d: 'Immediate Past President: continuitate, consultanță și succesiune',
    note: 'IPP vede MyToast-urile celorlalți ofițeri în mod consultativ, fără drept de modificare.',
    quick: [['Adaugă recomandare', 'recomandari', { status: 'propusă' }], ['Actualizează handover', 'handover'], ['Înregistrează lecție învățată', 'lectii']],
    s: [
      { key: 'handover', t: 'Handover', d: 'Checklist de predare și primire pentru fiecare funcție',
        f: [['functie', 'Funcție', 's', ['Președinte', 'VPE', 'VPM', 'VPPR', 'Trezorier', 'Secretar', 'Sergent']], ['pas', 'Ce se predă', 't'], ['status', 'Status', 's', ['de făcut', 'gata']]], cols: ['functie', 'pas', 'status'] },
      { key: 'recomandari', t: 'Recomandări strategice', d: 'Propuneri pentru boardul actual',
        f: [['recomandare', 'Recomandare', 't'], ['pentru', 'Pentru', 's', ['tot boardul', 'Președinte', 'VPE', 'VPM', 'VPPR', 'Trezorier', 'Secretar', 'Sergent']], ['status', 'Status', 's', ['propusă', 'acceptată', 'implementată']]] },
      { key: 'lectii', t: 'Lessons learned', d: 'Ce a funcționat și ce trebuie îmbunătățit',
        f: [['ce', 'Lecția', 't'], ['tip', 'Tip', 's', ['a funcționat', 'de îmbunătățit']], ['mandat', 'Mandat', 't']] },
      { key: 'mentorat', t: 'Mentorat board', d: 'Sprijin pentru echipa actuală',
        f: [['ofiter', 'Ofițer', 'n'], ['subiect', 'Subiect', 't'], ['data', 'Data', 'd'], ['note', 'Note', 'l']], cols: ['ofiter', 'subiect', 'data'] },
      { key: 'succesiune', t: 'Succesiune', d: 'Pregătirea tranziției către mandatul următor',
        f: [['functie', 'Funcție', 't'], ['candidat', 'Candidat', 'n'], ['pregatire', 'Pregătire', 'l'], ['status', 'Status', 's', ['de discutat', 'a acceptat', 'în pregătire']]], cols: ['functie', 'candidat', 'status'] },
      { key: 'istoric', t: 'Istoric mandate', d: 'Obiective, rezultate și rapoarte anterioare',
        f: [['mandat', 'Mandat', 't'], ['obiective', 'Obiective', 'l'], ['rezultate', 'Rezultate', 'l'], ['raport', 'Link raport', 't']], cols: ['mandat', 'obiective'] },
      { key: 'traditii', t: 'Tradițiile clubului', d: 'Evenimente recurente și bune practici',
        f: [['eveniment', 'Tradiție', 't'], ['cand', 'Când', 't'], ['note', 'Note', 'l']] },
    ],
  };

  // "Obiectivele mandatului" on every officer's dashboard (the President edits them in his)
  POS.forEach(function (p) {
    // After the role's first section; on the VPE dashboard after the Pathways tracker and the mentor pairs
    // the other officers: their mandate plan (dashboard-mandate-objectives.js) and their Club Success Plan goals
    if (p !== 'pres') D[p].s.splice(p === 'vpe' ? 2 : 1, 0, { key: 'mandat', w: 'mandate', link: '#rol/pres', linkT: 'Tot planul', drive: 'actionPlan', t: 'Planul de mandat', d: 'Planurile tale de acțiune pentru mandat și obiectivele din Club Success Plan pe numele tău' });
  });
  // Before each board meeting every officer sends the secretary their topics and a task update (api/dash.js, prepView)
  POS.forEach(function (p) {
    D[p].s.splice(p === 'sec' ? 1 : 0, 0, { key: 'prep', w: 'boardPrep', t: 'Pregătire ședință de board', d: p === 'sec' ? 'Subiectele tale de discutat și update-ul la taskurile tale din board; intră în lista de mai sus' : 'Subiectele tale de discutat și update-ul la taskurile tale din board, pentru secretar' });
  });

  // Drive links, edited once in Setări: [key, label, who uses it]
  var LINKS = [
    ['actionPlan', 'Action Plan', 'toți ofițerii'],
    ['concursuri', 'Concursuri', 'VPE'], ['workshopuri', 'Workshopuri', 'VPE'], ['formulare', 'Evaluări și formulare', 'VPE'],
    ['media', 'Media library', 'VPPR'], ['consimtamant', 'Consimțământ media', 'VPPR'], ['brand', 'Brand kit', 'VPPR'], ['parteneri', 'Parteneriate', 'VPPR'],
    ['finante', 'Evidența financiară', 'Trezorier'],
    ['corespondenta', 'Corespondență', 'Secretar'], ['arhiva', 'Arhivă', 'Secretar'],
    ['manualMentor', 'Manualul mentorului', 'Mentorat'],
  ];

  // Status values that read as done, waiting or a problem (pill colours)
  var GOOD = ['atins', 'plătit', 'aprobat', 'gata', 'integrat', 'confirmat', 'publicat', 'implementată', 'acceptată', 'membru', 'rezolvat', 'scutit', 'cumpărat', 'activ', 'pregătit', 'ales', 'trimis', 'da', 'bună', 'ținută'];
  var BAD = ['întârziat', 'respins', 'pierdut', 'defectă', 'deschis', 'nu', 'refuzat', 'respinsă', 'amânat', 'anulată'];
  var WAIT = ['de aprobat', 'de plătit', 'de alocat mentor', 'de făcut', 'nouă', 'de verificat', 'aprobare'];

  var api = { D: D, DCP_GOALS: DCP_GOALS, DCP_OLD: DCP_OLD, LINKS: LINKS, POS: POS, POS_SHORT: POS_SHORT, PATHS: PATHS, GOOD: GOOD, BAD: BAD, WAIT: WAIT };
  api.section = function (pos, key) { var d = D[pos]; return d ? d.s.filter(function (x) { return x.key === key; })[0] || null : null; };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TM_ROLES = api;
})(typeof window !== 'undefined' ? window : this);
