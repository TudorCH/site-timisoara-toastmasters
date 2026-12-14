/* Officer dashboards: one per club position. Shared by the browser (window.TM_ROLES) and /api/dash (require).
 *
 * Each dashboard has sections. A section is either
 *   a list   { key, t, d, f: [[field, label, type, options]], cols?, priv?, seed? }
 *   a link   { key, t, d, link, w? }            opens another page of the dashboard or /admin
 *   a widget { key, t, d, w }                   computed from data the club already has
 * Field types: t text, l long text, d date, n member name, num number, m money (lei), s select (options).
 * priv: only the owner, the President and admins see the section (money, guests' contacts, consents).
 * A list whose fields include "status" shows it as a coloured pill; "de aprobat" goes to the President's approvals.
 * Quick actions: [label, section, preset fields] or [label, '#route'].
 */
(function (root) {
  'use strict';
  var PATHS = ['Dynamic Leadership', 'Engaging Humor', 'Motivational Strategies', 'Persuasive Influence', 'Presentation Mastery', 'Visionary Communication'];
  var POS = ['pres', 'vpe', 'vpm', 'vppr', 'treas', 'sec', 'saa', 'ipp'];
  var POS_SHORT = { pres: 'Președinte', vpe: 'VPE', vpm: 'VPM', vppr: 'VPPR', treas: 'Trezorier', sec: 'Secretar', saa: 'Sergent', ipp: 'IPP' };

  var D = {};
  D.pres = {
    t: 'Dashboard Președinte', d: 'Management strategic și monitorizarea clubului',
    quick: [['Adaugă obiectiv', 'obiective'], ['Delegă task', '#board'], ['Planifică ședință de board', 'sedinte'], ['Generează raport', 'rapoarte']],
    s: [
      { key: 'kpi', w: 'clubStats', t: 'Statistici club', d: 'Membri, roluri libere, prezență și evenimente' },
      { key: 'aprobari', w: 'approvals', t: 'Aprobări interne', d: 'Tot ce așteaptă aprobare în dashboardurile ofițerilor' },
      { key: 'obiective', t: 'Club Success Plan', d: 'Obiective, responsabili, termene și progres',
        f: [['titlu', 'Obiectiv', 't'], ['resp', 'Responsabil', 'n'], ['termen', 'Termen', 'd'], ['progres', 'Progres %', 'num'], ['status', 'Status', 's', ['planificat', 'în lucru', 'atins', 'amânat']]] },
      { key: 'dcp', t: 'Distinguished Club Program', d: 'Cele 10 obiective DCP, realizat față de țintă',
        f: [['obiectiv', 'Obiectiv DCP', 't'], ['realizat', 'Realizat', 'num'], ['tinta', 'Țintă', 'num'], ['note', 'Note', 'l']], cols: ['obiectiv', 'realizat', 'tinta'],
        seed: [['Level 1: 4 membri', 0, 4], ['Level 2: 2 membri', 0, 2], ['Încă 2 membri Level 2', 0, 2], ['Level 3: 2 membri', 0, 2], ['Level 4, Path Completion sau DTM: 1 membru', 0, 1], ['Încă 1 membru Level 4+', 0, 1], ['4 membri noi', 0, 4], ['Încă 4 membri noi', 0, 4], ['Training ofițeri: 4 în fiecare rundă', 0, 4], ['Cotizații și raportul de ofițeri la timp', 0, 1]].map(function (x) { return { obiectiv: x[0], realizat: String(x[1]), tinta: String(x[2]) }; }) },
      { key: 'board', link: '#board', w: 'boardByOwner', t: 'Management board', d: 'Sarcinile fiecărui ofițer din board-ul de idei' },
      { key: 'sedinte', t: 'Ședințe de board', d: 'Agende, decizii și procese verbale',
        f: [['data', 'Data', 'd'], ['agenda', 'Agenda', 'l'], ['decizii', 'Decizii', 'l'], ['pv', 'Link proces verbal', 't']], cols: ['data', 'agenda'] },
      { key: 'financiar', w: 'finance', t: 'Situație financiară', d: 'Venituri, cheltuieli și sold, din registrul trezorierului', priv: 1 },
      { key: 'calendar', link: '#calendar', w: 'events', t: 'Calendar strategic', d: 'Concursuri, traininguri și workshopuri' },
      { key: 'rapoarte', t: 'Rapoarte', d: 'Rapoarte lunare și de final de mandat',
        f: [['titlu', 'Raport', 't'], ['perioada', 'Perioada', 't'], ['link', 'Link', 't'], ['note', 'Note', 'l']] },
      { key: 'sugestii', t: 'Sugestii de la membri', d: 'Ce trimit membrii din „Parcursul meu”',
        f: [['text', 'Sugestie', 'l'], ['de_la', 'De la', 't'], ['status', 'Status', 's', ['nouă', 'discutată', 'implementată', 'respinsă']]], cols: ['text', 'de_la', 'status'] },
    ],
  };
  D.vpm = {
    t: 'Dashboard VPM', d: 'Vice President Membership: recrutare, integrare și retenție',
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
      { key: 'reinnoiri', w: 'renewals', t: 'Reînnoiri', d: 'Statusul cotizațiilor, din dashboardul trezorierului' },
      { key: 'feedback', t: 'Feedback', d: 'Motive de înscriere, de plecare și satisfacție',
        f: [['nume', 'Cine', 't'], ['tip', 'Tip', 's', ['motiv înscriere', 'motiv plecare', 'satisfacție']], ['note', 'Ce a spus', 'l']] },
      { key: 'campanii', t: 'Campanii de recrutare', d: 'Obiective și rezultate',
        f: [['nume', 'Campanie', 't'], ['perioada', 'Perioada', 't'], ['obiectiv', 'Obiectiv', 't'], ['rezultat', 'Rezultat', 'l']] },
    ],
  };
  D.vpe = {
    t: 'Dashboard VPE', d: 'Vice President Education: educație și dezvoltarea membrilor',
    quick: [['Creează agendă', '/admin/agenda'], ['Asignează mentor', 'mentorat'], ['Actualizează progres', 'pathways'], ['Programează workshop', 'workshopuri']],
    s: [
      { key: 'agende', link: '/admin/agenda', w: 'openRoles', t: 'Agende și distribuirea rolurilor', d: 'Rolurile libere din următoarele ședințe' },
      { key: 'discursuri', w: 'speechQueue', t: 'Speech tracker', d: 'Discursurile declarate de membri, de confirmat' },
      { key: 'roluri', link: '#home', w: 'roleLeaders', t: 'Role tracker', d: 'Cine a făcut cele mai multe roluri' },
      { key: 'pathways', t: 'Pathways tracker', d: 'Path, nivel, proiect și progres confirmat',
        f: [['membru', 'Membru', 'n'], ['path', 'Path', 's', PATHS], ['nivel', 'Nivel', 'num'], ['proiect', 'Proiect', 't'], ['status', 'Status', 's', ['declarat', 'confirmat']]],
        cols: ['membru', 'path', 'nivel', 'status'] },
      { key: 'mentorat', t: 'Mentorat', d: 'Perechi mentor și mentee, obiective și progres',
        f: [['mentee', 'Mentee', 'n'], ['mentor', 'Mentor', 'n'], ['obiective', 'Obiective', 'l'], ['status', 'Status', 's', ['de alocat mentor', 'activ', 'încheiat']]],
        cols: ['mentee', 'mentor', 'status'] },
      { key: 'obiective', t: 'Obiective educaționale', d: 'Planul individual de dezvoltare',
        f: [['membru', 'Membru', 'n'], ['obiectiv', 'Obiectiv', 't'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['planificat', 'în lucru', 'atins']]] },
      { key: 'concursuri', t: 'Concursuri', d: 'Participanți, eligibilitate și rezultate',
        f: [['concurs', 'Concurs', 't'], ['data', 'Data', 'd'], ['participanti', 'Participanți', 'l'], ['rezultate', 'Rezultate', 'l']], cols: ['concurs', 'data'] },
      { key: 'workshopuri', t: 'Workshopuri', d: 'Calendar, traineri și materiale',
        f: [['titlu', 'Workshop', 't'], ['data', 'Data', 'd'], ['trainer', 'Trainer', 'n'], ['materiale', 'Link materiale', 't']] },
      { key: 'evaluari', link: '#formulare', t: 'Evaluări și formulare', d: 'Rezultatele formularelor de rol, pe ședințe' },
    ],
  };
  D.vppr = {
    t: 'Dashboard VPPR', d: 'Vice President Public Relations: marketing, comunicare și imagine',
    quick: [['Adaugă postare', 'content'], ['Publică eveniment', '#calendar/nou'], ['Încarcă material', 'media'], ['Creează campanie', 'campanii']],
    s: [
      { key: 'pipeline', w: 'contentPipeline', t: 'Content pipeline', d: 'Idee, redactare, design, aprobare, publicare' },
      { key: 'content', t: 'Content calendar', d: 'Planul editorial pe canale',
        f: [['titlu', 'Postare', 't'], ['canal', 'Canal', 's', ['Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'site', 'email']], ['data', 'Data', 'd'], ['etapa', 'Etapa', 's', ['idee', 'redactare', 'design', 'aprobare', 'publicat']], ['resp', 'Responsabil', 'n'], ['note', 'Note', 'l']],
        cols: ['titlu', 'canal', 'data', 'etapa'] },
      { key: 'campanii', t: 'Campanii de promovare', d: 'Obiective, buget, canale și rezultate',
        f: [['nume', 'Campanie', 't'], ['canale', 'Canale', 't'], ['buget', 'Buget', 'm'], ['perioada', 'Perioada', 't'], ['rezultate', 'Rezultate', 'l']] },
      { key: 'site', link: '/admin', t: 'Administrare site', d: 'Articole, evenimente și pagini publice' },
      { key: 'analytics', link: '/admin/stats', t: 'Analytics', d: 'Vizite pe site și formulare trimise' },
      { key: 'media', t: 'Media library', d: 'Fotografii, video și materiale grafice',
        f: [['titlu', 'Material', 't'], ['link', 'Link', 't'], ['data', 'Data', 'd'], ['acord', 'Acord media', 's', ['da', 'de verificat', 'nu']]], cols: ['titlu', 'data', 'acord'] },
      { key: 'consimtamant', t: 'Consimțământ media', d: 'Acordurile pentru folosirea imaginilor', priv: 1,
        f: [['persoana', 'Persoana', 'n'], ['data', 'Data acordului', 'd'], ['tip', 'Pentru', 's', ['foto', 'video', 'foto și video', 'refuzat']], ['pana', 'Valabil până', 'd']] },
      { key: 'brand', t: 'Brand kit', d: 'Logo, fonturi, culori și template-uri',
        f: [['nume', 'Element', 't'], ['link', 'Link', 't'], ['note', 'Note', 'l']] },
      { key: 'parteneri', t: 'Parteneriate', d: 'Colaboratori, presă și sponsori',
        f: [['nume', 'Partener', 't'], ['tip', 'Tip', 's', ['presă', 'sponsor', 'colaborator', 'locație']], ['contact', 'Contact', 't'], ['status', 'Status', 's', ['de contactat', 'în discuții', 'activ', 'încheiat']]] },
    ],
  };
  D.treas = {
    t: 'Dashboard Trezorier', d: 'Management financiar',
    quick: [['Înregistrează plată', 'registru', { tip: 'venit' }], ['Adaugă cheltuială', 'registru', { tip: 'cheltuială' }], ['Solicită aprobare', 'deconturi', { status: 'de aprobat' }], ['Generează raport', '@csv:registru']],
    s: [
      { key: 'kpi', w: 'finance', t: 'Situație financiară', d: 'Venituri, cheltuieli și sold', priv: 1 },
      { key: 'registru', t: 'Registru financiar', d: 'Toate tranzacțiile clubului', priv: 1,
        f: [['data', 'Data', 'd'], ['descriere', 'Descriere', 't'], ['tip', 'Tip', 's', ['venit', 'cheltuială']], ['suma', 'Sumă', 'm'], ['categorie', 'Categorie', 's', ['cotizații', 'TMI', 'locație', 'materiale', 'evenimente', 'sponsorizări', 'altele']], ['document', 'Document', 't']],
        cols: ['data', 'descriere', 'tip', 'suma'] },
      { key: 'buget', w: 'budget', t: 'Buget anual', d: 'Planificat față de realizat, pe categorii', priv: 1,
        f: [['categorie', 'Categorie', 's', ['cotizații', 'TMI', 'locație', 'materiale', 'evenimente', 'sponsorizări', 'altele']], ['planificat', 'Planificat', 'm'], ['note', 'Note', 'l']] },
      { key: 'cotizatii', t: 'Cotizații membri', d: 'Sumă, termen și status. Membrul își vede statusul în „Parcursul meu”.', priv: 1,
        f: [['membru', 'Membru', 'n'], ['perioada', 'Perioada', 't'], ['suma', 'Sumă', 'm'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['de plătit', 'plătit', 'întârziat', 'scutit']]],
        cols: ['membru', 'termen', 'status'] },
      { key: 'deconturi', t: 'Deconturi și solicitări', d: 'Cereri, aprobări și documente. Achizițiile cerute de Sergent apar aici.', priv: 1,
        f: [['solicitant', 'Solicitant', 'n'], ['ce', 'Pentru ce', 't'], ['suma', 'Sumă', 'm'], ['status', 'Status', 's', ['de aprobat', 'aprobat', 'respins', 'plătit']], ['document', 'Document', 't']],
        cols: ['solicitant', 'ce', 'suma', 'status'] },
      { key: 'tmi', t: 'Cotizații TMI', d: 'Plățile către Toastmasters International', priv: 1,
        f: [['perioada', 'Perioada', 't'], ['suma', 'Sumă', 'm'], ['data', 'Data plății', 'd'], ['status', 'Status', 's', ['de plătit', 'plătit']]] },
      { key: 'recurente', t: 'Cheltuieli recurente', d: 'Locație, materiale și abonamente', priv: 1,
        f: [['ce', 'Cheltuială', 't'], ['suma', 'Sumă', 'm'], ['frecventa', 'Frecvență', 's', ['lunar', 'semestrial', 'anual']], ['urmatoarea', 'Următoarea plată', 'd']] },
      { key: 'evenimente', t: 'Bugete evenimente', d: 'Concursuri, workshopuri și bootcampuri', priv: 1,
        f: [['eveniment', 'Eveniment', 't'], ['buget', 'Buget', 'm'], ['cheltuit', 'Cheltuit', 'm'], ['note', 'Note', 'l']] },
      { key: 'sponsorizari', t: 'Sponsorizări', d: 'Contribuțiile financiare primite', priv: 1,
        f: [['sponsor', 'Sponsor', 't'], ['suma', 'Sumă', 'm'], ['data', 'Data', 'd'], ['note', 'Note', 'l']] },
    ],
  };
  D.saa = {
    t: 'Dashboard Sergent', d: 'Sergeant at Arms: logistică și organizare',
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
    t: 'Dashboard Secretar', d: 'Administrare, documentație și evidență oficială',
    quick: [['Creează proces verbal', 'pv', { status: 'ciornă' }], ['Înregistrează decizie', 'decizii', { status: 'de făcut' }], ['Încarcă document', 'documente'], ['Înregistrează prezență', 'prezenta']],
    s: [
      { key: 'pv', t: 'Procese verbale', d: 'Redactare, aprobare și arhivare',
        f: [['data', 'Data', 'd'], ['tip', 'Ședința', 's', ['board', 'club', 'adunare generală']], ['link', 'Link document', 't'], ['status', 'Status', 's', ['ciornă', 'aprobat', 'trimis']]] },
      { key: 'decizii', t: 'Registrul deciziilor', d: 'Fiecare decizie cu responsabil devine automat card în board-ul de idei',
        f: [['decizie', 'Decizie', 't'], ['data', 'Data', 'd'], ['resp', 'Responsabil', 'n'], ['termen', 'Termen', 'd'], ['status', 'Status', 's', ['de făcut', 'în lucru', 'gata']]], cols: ['decizie', 'resp', 'status'] },
      { key: 'prezenta', t: 'Prezență', d: 'Participarea la ședințe. VPM vede cifrele în statistici.',
        f: [['data', 'Ședința', 'd'], ['membri', 'Membri prezenți', 'num'], ['invitati', 'Invitați', 'num'], ['note', 'Note', 'l']], cols: ['data', 'membri', 'invitati'] },
      { key: 'documente', t: 'Documente oficiale', d: 'Regulamente, statut și formulare',
        f: [['titlu', 'Document', 't'], ['tip', 'Tip', 's', ['statut', 'regulament', 'cod de conduită', 'ghid', 'formular', 'altul']], ['link', 'Link', 't']] },
      { key: 'corespondenta', t: 'Corespondență', d: 'Comunicări oficiale primite și trimise',
        f: [['data', 'Data', 'd'], ['subiect', 'Subiect', 't'], ['cu', 'De la sau către', 't'], ['directie', 'Direcție', 's', ['primită', 'trimisă']]], cols: ['data', 'subiect', 'directie'] },
      { key: 'mandate', t: 'Registrul mandatelor', d: 'Componența boardului, pe mandate',
        f: [['mandat', 'Mandat', 't'], ['functie', 'Funcție', 't'], ['persoana', 'Persoana', 'n']], seed: 'board' },
      { key: 'alegeri', t: 'Alegeri', d: 'Candidați și rezultate',
        f: [['data', 'Data', 'd'], ['functie', 'Funcție', 't'], ['candidat', 'Candidat', 'n'], ['rezultat', 'Rezultat', 's', ['ales', 'neales']]] },
      { key: 'istoric', t: 'Istoricul clubului', d: 'Evenimente și momente importante',
        f: [['data', 'Data', 'd'], ['eveniment', 'Ce s-a întâmplat', 't'], ['note', 'Note', 'l']] },
      { key: 'arhiva', t: 'Arhivă', d: 'Documente organizate pe mandate',
        f: [['titlu', 'Document', 't'], ['mandat', 'Mandat', 't'], ['link', 'Link', 't']] },
    ],
  };
  D.ipp = {
    t: 'Dashboard IPP', d: 'Immediate Past President: continuitate, consultanță și succesiune',
    note: 'IPP vede dashboardurile celorlalți ofițeri în mod consultativ, fără drept de modificare.',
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
      { key: 'pipeline', t: 'Leadership pipeline', d: 'Membri care pot deveni viitori ofițeri',
        f: [['membru', 'Membru', 'n'], ['rol', 'Rol potrivit', 't'], ['pasi', 'Următorii pași', 'l'], ['status', 'Status', 's', ['identificat', 'în pregătire', 'pregătit']]], cols: ['membru', 'rol', 'status'] },
      { key: 'succesiune', t: 'Succesiune', d: 'Pregătirea tranziției către mandatul următor',
        f: [['functie', 'Funcție', 't'], ['candidat', 'Candidat', 'n'], ['pregatire', 'Pregătire', 'l'], ['status', 'Status', 's', ['de discutat', 'a acceptat', 'în pregătire']]], cols: ['functie', 'candidat', 'status'] },
      { key: 'istoric', t: 'Istoric mandate', d: 'Obiective, rezultate și rapoarte anterioare',
        f: [['mandat', 'Mandat', 't'], ['obiective', 'Obiective', 'l'], ['rezultate', 'Rezultate', 'l'], ['raport', 'Link raport', 't']], cols: ['mandat', 'obiective'] },
      { key: 'traditii', t: 'Tradițiile clubului', d: 'Evenimente recurente și bune practici',
        f: [['eveniment', 'Tradiție', 't'], ['cand', 'Când', 't'], ['note', 'Note', 'l']] },
    ],
  };

  // Status values that read as done, waiting or a problem (pill colours)
  var GOOD = ['atins', 'plătit', 'aprobat', 'gata', 'integrat', 'confirmat', 'publicat', 'implementată', 'acceptată', 'membru', 'rezolvat', 'scutit', 'cumpărat', 'activ', 'pregătit', 'ales', 'trimis', 'da', 'bună'];
  var BAD = ['întârziat', 'respins', 'pierdut', 'defectă', 'deschis', 'nu', 'refuzat', 'respinsă', 'amânat'];
  var WAIT = ['de aprobat', 'de plătit', 'de alocat mentor', 'de făcut', 'nouă', 'de verificat', 'aprobare'];

  var api = { D: D, POS: POS, POS_SHORT: POS_SHORT, PATHS: PATHS, GOOD: GOOD, BAD: BAD, WAIT: WAIT };
  api.section = function (pos, key) { var d = D[pos]; return d ? d.s.filter(function (x) { return x.key === key; })[0] || null : null; };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TM_ROLES = api;
})(typeof window !== 'undefined' ? window : this);
