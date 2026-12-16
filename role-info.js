/* What each meeting role does: the "i" next to a role in MyToast (role sign-up).
   Sources: toastmasters.org/membership/club-meeting-roles (one page per role), the club's own rules
   (time limits from the MyToast forms, Table Topics about 25-30 minutes, the grammarian's report
   at most 6 minutes, from Andrada's "Momente educaționale") and the club's agenda.
   form: the MyToast form tab used for the role; link: the role's page on toastmasters.org. */
(function () {
  var TI = 'https://www.toastmasters.org/membership/club-meeting-roles/';
  window.TM_ROLE_INFO = {
    tme: {
      link: TI + 'toastmaster',
      ro: { t: 'Toastmaster-ul serii', s: 'Gazda și moderatorul ședinței: o deschide, leagă momentele între ele și ține ritmul serii.',
        before: ['Ia agenda de la VPE și verifică cu fiecare om rolul lui.', 'Pregătește prezentarea vorbitorilor: titlul discursului, proiectul, obiectivele și timpul.', 'Alege, dacă vrei, o temă a serii și câteva tranziții scurte.'],
        during: ['Explică pe scurt cum decurge ședința, mai ales pentru invitați.', 'Prezintă fiecare vorbitor și fiecare rol, apoi dă cuvântul mai departe.', 'Ține ședința în timp și energia sălii sus, mai ales după un discurs greu.'],
        after: ['Închide ședința și îi dă cuvântul Președintelui.'],
        time: 'Remarcile tale: în jur de 5 minute, restul e moderare.',
        tip: 'De obicei îl ia cineva care cunoaște deja bine ședințele clubului.' },
      en: { t: 'Toastmaster of the Evening', s: 'The host and moderator: opens the meeting, links its parts together and keeps the pace.',
        before: ['Get the agenda from the VPE and confirm each role with its person.', 'Prepare the speaker introductions: speech title, project, objectives and time.', 'Optionally pick a theme for the evening and a few short transitions.'],
        during: ['Briefly explain how the meeting works, especially for guests.', 'Introduce every speaker and role, then hand over.', 'Keep the meeting on time and the energy up, especially after a heavy speech.'],
        after: ['Close the meeting and hand over to the President.'],
        time: 'Your own remarks: about 5 minutes; the rest is moderating.',
        tip: 'Usually taken by someone who already knows the club\'s meetings well.' }
    },
    ttm: {
      link: TI + 'topicsmaster', form: 'tt',
      ro: { t: 'Table Topics Master', s: 'Conduce sesiunea de discursuri improvizate: pune întrebări la care oamenii răspund pe loc.',
        before: ['Pregătește din timp subiecte la care oricine poate avea o părere, nu teme de specialitate.', 'Pregătește câteva în plus, ca să nu rămâi fără.'],
        during: ['Explică regulile pe scurt și cheamă vorbitori, mai ales pe cei fără alt rol în seara aceea.', 'Nu pune aceeași întrebare la doi oameni decât dacă vrei intenționat păreri opuse.', 'Notează cine a vorbit și despre ce.'],
        after: ['Cere votul pentru cel mai bun discurs improvizat.'],
        time: 'Sesiunea: 25-30 de minute. Fiecare răspuns: 1-2 minute (verde la 1, galben la 1:30, roșu la 2).',
        tip: 'Invitații pot răspunde și ei, dar întreabă-i întâi dacă vor.' },
      en: { t: 'Table Topics Master', s: 'Runs the impromptu speaking session: asks questions people answer on the spot.',
        before: ['Prepare topics anyone can have an opinion on, not specialist themes.', 'Prepare a few extra so you don\'t run out.'],
        during: ['Explain the rules briefly and call on speakers, especially members with no other role that evening.', 'Don\'t ask two people the same thing unless you want opposing views on purpose.', 'Note who spoke and about what.'],
        after: ['Ask for the vote for the best Table Topics speaker.'],
        time: 'Session: 25-30 minutes. Each answer: 1-2 minutes (green at 1, yellow at 1:30, red at 2).',
        tip: 'Guests may answer too, but ask them first whether they want to.' }
    },
    ge: {
      link: TI + 'general-evaluator', form: 'ge',
      ro: { t: 'Evaluator general', s: 'Evaluează ședința în ansamblu și conduce partea de evaluări, inclusiv rapoartele rolurilor tehnice.',
        before: ['Confirmă cu cronometrorul, Ah-counter-ul și gramaticianul că știu ce au de făcut.', 'Verifică programul cu Toastmaster-ul serii.', 'Asigură-te că evaluatorii știu pe cine evaluează.'],
        during: ['Notează tot: punctualitate, organizare, energie, cum și-a făcut fiecare rolul.', 'Explică pe scurt rostul evaluărilor și cheamă evaluatorii și rapoartele.'],
        after: ['Dă evaluarea ședinței: ce a mers bine, ce se poate face mai bine, inclusiv despre evaluatori.'],
        time: 'Raportul tău vine la final, după rapoartele rolurilor tehnice.',
        tip: 'Folosește formularul de evaluator general din MyToast ca listă de verificare.' },
      en: { t: 'General Evaluator', s: 'Evaluates the meeting as a whole and runs the evaluation part, including the reports of the technical roles.',
        before: ['Confirm with the timer, Ah-counter and grammarian that they know their tasks.', 'Check the programme with the Toastmaster of the Evening.', 'Make sure the evaluators know whom they evaluate.'],
        during: ['Note everything: timing, organisation, energy, how each role was done.', 'Briefly explain the purpose of evaluations and call the evaluators and reports.'],
        after: ['Give the meeting\'s evaluation: what went well, what can be better, including the evaluators.'],
        time: 'Your report comes at the end, after the technical roles\' reports.',
        tip: 'Use the General Evaluator form in MyToast as a checklist.' }
    },
    timer: {
      link: TI + 'timer', form: 'timer',
      ro: { t: 'Cronometror', s: 'Măsoară timpul fiecărui vorbitor și îi arată cât mai are, cu verde, galben și roșu.',
        before: ['Ia luminile sau cartonașele de la Sergentul la arme și verifică-le.', 'Află din agendă timpii fiecărui discurs.'],
        during: ['Explică la început regulile și culorile.', 'Arată verde la timpul minim, galben la mijloc, roșu la maxim.', 'Notează timpul fiecăruia.'],
        after: ['La raport, spune numele și timpii. Prezentarea pe culori, începând cu verde, e mai ușor de urmărit decât o listă lungă.', 'Returnează echipamentul Sergentului la arme.'],
        time: 'Discurs: 5-6-7 min. Ice Breaker: 4-5-6. Evaluare: 2-2:30-3. Table Topics: 1-1:30-2.',
        tip: 'Cronometrul din formularul MyToast ține timpii pentru tine.' },
      en: { t: 'Timer', s: 'Times every speaker and shows how much time is left with green, yellow and red.',
        before: ['Get the lights or cards from the Sergeant at Arms and check them.', 'Look up each speech\'s timing in the agenda.'],
        during: ['Explain the rules and colours at the start.', 'Show green at the minimum, yellow in the middle, red at the maximum.', 'Write down each person\'s time.'],
        after: ['At the report, give names and times. Going colour by colour, starting with green, is easier to follow than a long list.', 'Return the equipment to the Sergeant at Arms.'],
        time: 'Speech: 5-6-7 min. Ice Breaker: 4-5-6. Evaluation: 2-2:30-3. Table Topics: 1-1:30-2.',
        tip: 'The stopwatch in the MyToast form keeps the times for you.' }
    },
    ah: {
      link: TI + 'ah-counter', form: 'ah',
      ro: { t: 'Ah-counter', s: 'Numără cuvintele de umplutură și pauzele prea lungi, ca fiecare să știe ce ticuri are.',
        before: ['Pregătește formularul din MyToast sau o foaie pentru notițe.'],
        during: ['Explică la început ce urmărești.', 'Notează la fiecare vorbitor „ăăă”, „deci”, „practic”, „gen”, „adică” și cuvintele repetate prea des.'],
        after: ['La raport, spune pe scurt ce ai observat la fiecare, fără să faci din asta o critică.'],
        time: 'Raportul e scurt și vine în partea de evaluări.',
        tip: 'Contează mai mult tiparul decât numărul exact: „deci” la început de frază, de exemplu.' },
      en: { t: 'Ah-Counter', s: 'Counts filler words and overlong pauses, so everyone learns their verbal habits.',
        before: ['Get the MyToast form ready, or a sheet for notes.'],
        during: ['Explain at the start what you listen for.', 'Note for each speaker the "um", "so", "like", "you know" and words used too often.'],
        after: ['At the report, briefly say what you noticed for each person, without turning it into criticism.'],
        time: 'The report is short and comes in the evaluation part.',
        tip: 'The pattern matters more than the exact count: "so" at the start of every sentence, for example.' }
    },
    gram: {
      link: TI + 'grammarian', form: 'gram',
      ro: { t: 'Gramatician', s: 'Urmărește limbajul serii, propune cuvântul serii și notează exprimările reușite și greșelile.',
        before: ['Alege cuvântul serii: provocator, dar ușor de folosit. Pregătește definiția și un exemplu.', 'Cuvântul îl poți afișa cu instrumentul „Cuvântul serii” din meniu.'],
        during: ['Prezintă cuvântul și roagă vorbitorii să-l folosească.', 'Notează cine l-a folosit, expresiile frumoase și greșelile de exprimare.'],
        after: ['Dă raportul: întâi ce a sunat bine, apoi ce se poate spune mai corect.'],
        time: 'Raportul: cel mult 6 minute. Mai scurt e mai bine.',
        tip: 'Alege 2-3 exemple bune și 2-3 greșeli, nu tot ce ai notat.' },
      en: { t: 'Grammarian', s: 'Follows the language of the evening, sets the word of the evening and notes good phrases and mistakes.',
        before: ['Pick the word of the evening: challenging but easy to use. Prepare a definition and an example.', 'You can show it with the "Word of the evening" tool in the menu.'],
        during: ['Present the word and ask the speakers to use it.', 'Note who used it, the nice turns of phrase and the language mistakes.'],
        after: ['Give your report: first what sounded good, then what could be said more correctly.'],
        time: 'Report: 6 minutes at most. Shorter is better.',
        tip: 'Pick 2-3 good examples and 2-3 mistakes, not everything you noted.' }
    },
    speaker: {
      link: TI + 'meeting-speaker',
      ro: { t: 'Vorbitor', s: 'Ține un discurs pregătit, dintr-un proiect Pathways.',
        before: ['Alege proiectul din Pathways și pregătește-ți și repetă discursul.', 'Trece titlul, path-ul și nivelul când iei rolul. Ajung în agendă.', 'Spune-i evaluatorului tău obiectivele proiectului și la ce vrei feedback.'],
        during: ['Vino puțin mai devreme ca să verifici sala.', 'Ține discursul în timpul proiectului.'],
        after: ['Ascultă evaluarea și notează ce iei cu tine pentru data viitoare.'],
        time: 'De obicei 5-7 minute. Ice Breaker: 4-6 minute.',
        tip: 'Marchează proiectul ca finalizat în Pathways Basecamp după ședință.' },
      en: { t: 'Speaker', s: 'Gives a prepared speech from a Pathways project.',
        before: ['Choose the Pathways project, prepare and rehearse your speech.', 'Fill in the title, path and level when you take the role. They go into the agenda.', 'Tell your evaluator the project\'s objectives and what you want feedback on.'],
        during: ['Arrive a little early to check the room.', 'Give your speech within the project\'s time.'],
        after: ['Listen to the evaluation and note what you take with you next time.'],
        time: 'Usually 5-7 minutes. Ice Breaker: 4-6 minutes.',
        tip: 'Mark the project as completed in Pathways Basecamp after the meeting.' }
    },
    evaluator: {
      link: TI + 'evaluator', form: 'eval',
      ro: { t: 'Evaluator', s: 'Dă feedback unui vorbitor: ce a mers bine, ce poate îmbunătăți și o încurajare.',
        before: ['Află de la vorbitor proiectul, obiectivele și la ce vrea feedback.', 'Citește criteriile proiectului din Pathways.'],
        during: ['Notează pe parcursul discursului lucruri concrete, cu exemple.'],
        after: ['Dă evaluarea pe scurt: punctele tari, 1-2 lucruri de îmbunătățit, o încheiere care încurajează.', 'Completează și evaluarea scrisă în Pathways, dacă vorbitorul ți-o cere.'],
        time: '2-3 minute (verde la 2, galben la 2:30, roșu la 3).',
        tip: 'Vorbește despre ce ai văzut și auzit, nu despre persoană.' },
      en: { t: 'Evaluator', s: 'Gives a speaker feedback: what went well, what can improve, and encouragement.',
        before: ['Ask the speaker about the project, its objectives and what they want feedback on.', 'Read the project\'s criteria in Pathways.'],
        during: ['Note concrete things during the speech, with examples.'],
        after: ['Give a short evaluation: strengths, 1-2 things to improve, an encouraging close.', 'Fill in the written evaluation in Pathways too, if the speaker asks you.'],
        time: '2-3 minutes (green at 2, yellow at 2:30, red at 3).',
        tip: 'Talk about what you saw and heard, not about the person.' }
    }
  };
  // roles.tme → tme, speeches.0.speaker → speaker
  window.TM_ROLE_INFO.keyOf = function (slot) { var m = /^roles\.(\w+)$/.exec(slot || ''); return m ? m[1] : (/\.speaker$/.test(slot) ? 'speaker' : /\.evaluator$/.test(slot) ? 'evaluator' : ''); };
})();
