/* ════════════════════════════════════════════════
   i18n — RO / EN language switcher
   ════════════════════════════════════════════════ */
(function () {

  /* ── Inject CSS for lang buttons ── */
  var css = document.createElement('style');
  css.textContent =
    '.lang-btn{padding:3px;border-radius:50%;transition:all .2s ease;cursor:pointer;' +
    'background:transparent;border:2px solid transparent;opacity:0.5;line-height:0;' +
    'display:inline-flex;align-items:center;justify-content:center;}' +
    '.lang-btn:hover{opacity:0.85;}' +
    '.lang-btn.active{border-color:rgba(255,255,255,.9);opacity:1;box-shadow:0 0 0 1px rgba(255,255,255,.2);}' +
    '.footer-link:hover,.footer-link:active{color:#F2DF74!important;}';
  document.head.appendChild(css);

  /* ── English translations (RO is already in the HTML) ── */
  var T = {
    /* ─ Nav / shared ─ */
    'nav-home':        'Home',
    'nav-about':       'About us',
    'nav-gallery':     'Gallery',
    'nav-blog':        'Blog',
    'nav-contact':     'Contact',
    'nav-cta':         'Join a meeting',
    'nav-util-label':  'Language:',
    'skip-link':       'Skip to content',

    /* ─ Footer ─ */
    'footer-nav-title':      'Navigation',
    'footer-nav-home':       'Home',
    'footer-nav-about':      'About us',
    'footer-nav-blog':       'Blog',
    'footer-nav-gallery':    'Gallery',
    'footer-nav-contact':    'Contact',
    'footer-where-title':    'Where & when',
    'footer-where-venue':    'ASIROM Building, 8th floor',
    'footer-when-day':       'Every Wednesday',
    'footer-free-title':     'Free entry',
    'footer-free-text':      'Guests are always welcome',
    'footer-aff-title':      'Affiliation & contact',
    'footer-aff-official':   'Official Toastmasters International club',
    'footer-aff-district':   'District 231 · Division F · Area 1',
    'footer-aff-whatsapp':   'Club WhatsApp community',
    'footer-legal-cookies':  'Cookie policy',
    'footer-legal-privacy':  'Privacy',
    'footer-legal-gdpr':     'GDPR',
    'footer-desc':           'The first Toastmasters club founded in Romania. A safe space for weekly practice, honest feedback and impactful communication.',
    'footer-copyright':      '© 2026 Timișoara Toastmasters. All rights reserved.',
    'footer-disclaimer':     'The information on this site is intended solely for Toastmasters members, for Toastmasters activities. It may not be used for non-Toastmasters solicitations or distribution of materials and information.',

    /* ─ Index: Hero ─ */
    'idx-hero-line1':  'Public Speaking',
    'idx-hero-line2':  'in Timișoara',
    'idx-hero-desc':   'Every Wednesday evening, people from Timișoara gather to speak, receive honest feedback, and grow.<br class="hidden lg:inline" /> <strong class="text-white font-semibold">Attendance as a guest is free.</strong>',
    'idx-cta1':        'Join a meeting!',
    'idx-cta2':        'See how it works',
    'idx-proof1':      'Running nonstop since 2008',
    'idx-proof2':      'The #1 club in Romania',
    'hero-next-label': 'Next meeting:',
    'idx-stat1':       'years active',
    'idx-stat2':       'excellence awards',
    'idx-stat3':       'clubs worldwide',
    'idx-band1-l':     'Years active',
    'idx-band1-s':     'The first club founded in the country',
    'idx-band2-l':     'Speeches',
    'idx-band2-s':     'Thousands of minutes on stage',
    'idx-band3-l':     'Members trained',
    'idx-band3-s':     'Active leaders in the community',
    'idx-band4-l':     'Awards',
    'idx-band4-s':     'National contests won',

    /* ─ Index: De ce noi ─ */
    'idx-dece-badge':   'Why us?',
    'idx-dece-h2':      'Why Timișoara Toastmasters?',
    'idx-dece-p':       'Effective communication is not an innate talent, it\'s a skill that can be learned and practiced.',
    'idx-card1-title':  'Communication & Impact',
    'idx-card1-body':   'At every meeting you give or listen to a speech. You don\'t read about communication, you practice it.',
    'idx-card2-title':  'Managing Nerves',
    'idx-card2-body':   'Speaking in front of a group is a skill. Members who were shaking at their first speech now speak confidently in any context.',
    'idx-card3-title':  'Personal Development',
    'idx-card3-body':   'You take on small and big roles at your own pace. Every meeting adds a concrete skill.',
    'idx-card4-title':  'Leadership & Networking',
    'idx-card4-body':   'You meet people from different fields and see them again every week. That is how lasting relationships form, beyond a LinkedIn connection.',

    /* ─ Index: Journey ─ */
    'idx-jrn-badge':    'Your Journey',
    'idx-jrn-h2':       'What your Toastmasters journey looks like',
    'idx-jrn-p':        'From your first meeting as a guest to recognized leader, every step is supported by the community.',
    'idx-jrn-eyebrow':  'Your journey in the club',
    'idx-jrn-free':     'FREE',
    'idx-jrn-c0':       'You join a meeting for free, see how it runs and meet the members.',
    'idx-jrn-c1':       'You join the club and the Toastmasters International network, with access to Pathways.',
    'idx-jrn-c2':       'You start with short meeting roles: timer, grammarian, evaluator.',
    'idx-jrn-c3':       'You give the speeches in your chosen path, backed by a mentor from the club.',
    'idx-jrn-c4':       'You compete in speech contests, lead teams and help the club grow.',
    'idx-jrn-b0':       'No strings attached',
    'idx-jrn-b1':       'A worldwide network',
    'idx-jrn-b2':       'At your own pace',
    'idx-jrn-b3':       'Visible progress',
    'idx-jrn-b4':       'A role model for newcomers',
    'idx-jrn-cta-lead': 'It all starts with one simple step.',
    'idx-jrn-cta':      'Come meet us this Wednesday',
    'idx-jrn0-mob':     'Guest',
    'idx-jrn0-full':    'Come as<br>a guest',
    'idx-jrn1-mob':     'Member',
    'idx-jrn1-full':    'Become<br>a member',
    'idx-jrn2-mob':     'Roles',
    'idx-jrn2-full':    'First<br>roles',
    'idx-jrn4-mob':     'Leader',
    'idx-jrn4-full':    'Performance<br>& Leadership',
    'idx-panel0-step':  'Step 1',
    'idx-panel0-title': 'Come as a guest',
    'idx-panel0-body':  'You attend a meeting, observe how everything works, and speak with members. Zero pressure, attending as a guest is completely free, with no commitment.',
    'idx-panel1-step':  'Step 2',
    'idx-panel1-title': 'Become a member',
    'idx-panel1-body':  'You officially become a member of the club and Toastmasters International network, with full access to the Pathways platform and all development resources.',
    'idx-panel2-step':  'Step 3',
    'idx-panel2-title': 'Your first roles',
    'idx-panel2-body':  'You take on small roles at meetings: timer, grammar evaluator, filler-word counter, at your own pace, without pressure.',
    'idx-panel3-step':  'Step 4',
    'idx-panel3-title': 'Pathways + Mentoring',
    'idx-panel3-body':  'You follow a personalized curriculum of speeches and leadership projects, guided by an experienced mentor who helps you advance with confidence.',
    'idx-panel4-step':  'Step 5',
    'idx-panel4-title': 'Club leader',
    'idx-panel4-body':  'You compete in public speaking contests, lead teams, and inspire others. You become a role model for new members and contribute to the club\'s growth.',

    /* ─ Index: Gallery teaser ─ */
    'idx-gal-badge':  'Photo gallery',
    'idx-gal-h2':     'Moments from club life',
    'idx-gal-p':      'Meetings, events, and socializing, captured in images.',
    'idx-gal-cta':    'View full gallery',

    /* ─ Index: Reviews ─ */
    'idx-rev-badge':   'Reviews',
    /* ─ Home: redesign ─ */
    'idx-hero-eyebrow': 'The first Toastmasters club in Romania',
    'idx-dece-intro': "Here you practise every week, with people who tell you honestly what worked and what you can do better.",
    'idx-stat-years': "years of meetings in Timișoara",
    'idx-stat-free': "free meetings as a guest",
    'idx-stat-world': "Toastmasters members worldwide",
    /* ─ Home: întrebări frecvente ─ */
    'idx-qa-h2':      'Before you come',
    'idx-qa-intro':   'Answers to what almost every guest asks us before their first meeting.',
    'idx-qa-cta':     'Save your seat for Wednesday',
    'idx-qa-cost-q': "How much does it cost?",
    'idx-qa-cost-a': "Your first 10 meetings are free for guests, and they don't have to be consecutive. If you decide to join, there is a one-time 100 lei registration fee and a 500 lei membership fee per semester, which includes the Pathways learning program.",
    'idx-qa-speak-q': "Do I have to speak at my first meeting?",
    'idx-qa-speak-a': "No. You can simply watch and see how the evening goes. If you feel like it, you can answer a short impromptu question during Table Topics, but nobody will push you.",
    'idx-qa-lang-q': "What language are the meetings in?",
    'idx-qa-lang-a': "Romanian. The one exception is the last Wednesday of every month, when the whole meeting is in English, a good chance to practise the language too.",
    'idx-qa-format-q': "What does a club evening look like?",
    'idx-qa-format-a': "We meet on Wednesdays from 19:30 to 21:00. The evening has three parts: impromptu speaking on topics you get on the spot, prepared speeches by members, and evaluations, where every speaker gets concrete feedback on what worked and what to improve.",
    'idx-qa-where-q': "Where are you, and where can I park?",
    'idx-qa-where-a': "In the ASIROM building, 8th floor, Piața Consiliul Europei nr. 1 (near Iulius Town). There is free parking right next to the building, and trolleybuses 14, 17, 18 and buses E1, E2, E6 stop 1 to 4 minutes from the entrance.",
    'idx-qa-shy-q': "I get very nervous when I speak. Is this for me?",
    'idx-qa-shy-a': "Yes, especially then. Many members came the first time feeling nervous and stayed for years. You set your own pace, and the feedback is there to help you, not to judge you.",
    'idx-qa-signup-q': "How do I sign up as a guest?",
    'idx-qa-signup-a': "Pick a date in the calendar below and fill in the form. We'll contact you with all the details. You can also ask Toasty, the assistant in the corner of the page.",
    'idx-rev-h2':      'What do people who visited us say?',
    'idx-rev-p':      'Stories from our members and guests, after their first speeches and months of practice.',
    'idx-rev-fb-cta':  'See all reviews on Facebook',
    'idx-rev-g-cta':   'See all reviews on Google',

    /* ─ Index: Contact section ─ */
    'idx-ct-badge':   'Schedule & Registration',
    'idx-ct-h2':      'Come to a meeting!',
    'idx-ct-p':       'Choose a date from the calendar and fill in the form. We\'ll contact you with all the details.',
    'idx-form-h3':    'Register as a guest',
    'idx-prenume':    'First name',
    'idx-nome':       'Last name',
    'idx-email':      'Email',
    'idx-tel':        'Phone',
    'idx-optional':   '(optional)',
    'idx-sedinta':    'Preferred meeting',
    'idx-mesaj':      'Message',
    'idx-submit':     'Send request',
    'idx-ok-h':       'Thank you!',
    'idx-ok-p':       'Someone from our team will contact you within 24–48 hours with all the details.',
    'idx-cal-default':'Select a date first',
    'idx-maps':       'Open Maps',
    'idx-privacy-pre':'By submitting you accept our',
    'idx-privacy-lnk':'Privacy Policy',

    /* ─ Index: FAQ ─ */
    'idx-faq-badge':  'FAQ',
    'idx-faq-h2':     'Have a question?',
    'idx-faq-q1':     'How much does the first meeting cost?',
    'idx-faq-a1':     'The first meeting is completely free. You come as a guest, with no commitment. If you choose to become a member, the fee is paid every six months and covers all meetings in the season.',
    'idx-faq-q2':     'Where and when do meetings take place?',
    'idx-faq-a2':     'Wednesday evenings, 19:30–21:00, in the ASIROM Building, 8th floor, Piața Consiliul Europei no. 1, Timișoara. Meetings alternate between Romanian and English.',
    'idx-faq-q3':     'Do I need experience in public speaking?',
    'idx-faq-a3':     'Not at all. The club is open to everyone, regardless of experience. Many members came to their first meeting having never spoken in front of an audience. Progress is gradual and supported by the community.',
    'idx-faq-q4':     'How many people attend a meeting?',
    'idx-faq-a4':     'Usually 20–30 people. A meeting lasts 90 minutes and includes prepared speeches, impromptu speaking (Table Topics), and structured feedback from members.',
    'idx-faq-q5':     'Do I need to register in advance?',
    'idx-faq-a5':     'Not required, but recommended. Filling in the contact form helps us welcome you properly and reserve your spot. It takes under 2 minutes.',

    /* ─ Gallery page ─ */
    'gal-h1':         'Photo Gallery',
    'gal-p':          'Meetings, competitions, events and socializing, captured in images.',

    /* ─ Contact page ─ */
    'ct-hero-badge':  'Schedule & Registration',
    'blog-title':       'Blog | Timișoara Toastmasters',
    'blog-h1':          'Thoughts, techniques and stories <span class="text-gold">from the stage</span>',
    'blog-soon-title':  'The first articles are coming soon',
    'blog-soon-text':   'Club members are preparing guides, stories and news about public speaking. Until then, come to a meeting.',
    'blog-back':        'All articles',
    'blog-filters-aria':'Categories',
    'blog-empty':       'No articles in this category yet.',
    'blog-cta-title':   'You learn best by <span class="text-gold">practising</span>',
    'blog-cta-text':    'Come as a guest to a meeting on Wednesday evening. Attending is free.',
    'blog-cta-btn':     'Pick a meeting',
    'ct-hero-h1':     'The first meeting is free',
    'ct-hero-p':      'Pick a date from the calendar and come see what a meeting is like. We\'ll contact you within 24 hours.',
    'ct-hero-b1':     'Completely free as a guest',
    'ct-hero-b2':     'You don\'t have to speak',
    'ct-hero-b3':     'Wednesday, 19:30 – 21:00',
    'ct-hero-scroll': 'Book your seat below',
    'ct-form-h3':     'Register as a guest',
    'ct-prenume':     'First name',
    'ct-nome':        'Last name',
    'ct-email':       'Email',
    'ct-tel':         'Phone',
    'ct-optional':    '(optional)',
    'ct-sedinta':     'Preferred meeting',
    'ct-mesaj':       'Any questions before you come? <span class="text-gray-400 font-normal">(optional)</span>',
    'ct-cal-h3':      'Pick a meeting date',
    'ct-cal-hint':    'Meetings take place every Wednesday. The date you pick fills in the form automatically.',
    'ct-submit':      'Send request',
    'ct-ok-h':        'Thank you!',
    'ct-ok-p':        'Someone from our team will contact you within 24–48 hours with all the details.',
    'ct-maps':        'Open Maps',
    'ct-cal-default': 'Select a date first',

    /* ─ Despre noi page ─ */
    'hero-h1':          '17 Years of Public Speaking <span class="text-gold">in Timișoara</span>',
    'hero-d1':          'Wednesday, 19:30–21:00',
    'hero-d2':          'ASIROM Building, Timișoara',
    'hero-d3':          'Free entry',
    'mission-h2':       'What Is the Mission of a Toastmasters Club?',
    'mission-text':     '“The mission of a Toastmasters club is to provide a learning experience in a positive, mutually supportive environment where every member has the opportunity to develop communication and leadership skills, leading to greater self-confidence and personal and professional growth.”',
    'mission-source':   'Toastmasters International',
    'val-h2':           'What Are the Club\'s Values?',
    'val-v1-title':     'Integrity',
    'val-v1-body':      'We match our actions with our words, communicate with sincerity and honesty, acknowledge our mistakes, and always strive to do the right thing.',
    'val-v2-title':     'Respect',
    'val-v2-body':      'We treat all with dignity, welcome diverse perspectives, acknowledge all contributions, and critique but never demean.',
    'val-v3-title':     'Service',
    'val-v3-body':      'We strive to provide high-value, exceptional support by being responsive, attentive, and passionate in fulfilling our duties.',
    'val-v4-title':     'Excellence',
    'val-v4-body':      'We consistently strive to exceed expectations by upholding the Toastmasters Promise, innovating and optimizing quality to produce superior service.',
    'achiev-h2':        'The First Toastmasters Club in Romania',
    'achiev-p1':        'Since 2008, more than 200 people have come through our doors: they arrived nervous and left confident, one speech at a time.',
    'achiev-p2':        '17 years later, over 200 members have come through the club. Some gave their first public speech here. Others went on to lead teams, present at conferences, or become trainers.',
    'achiev-p3':        'Whether you\'re giving your first speech or have years of experience, <strong class="text-maroon">your place is here.</strong>',
    'achiev-s1':        'Years Active',
    'achiev-s1-short':  'years',
    'achiev-s2':        'Members Over Time',
    'achiev-s2-short':  'members',
    'achiev-s3':        'Speeches Delivered',
    'achiev-s3-short':  'speeches',
    'achiev-s4':        'Awards & Distinctions',
    'achiev-s4-short':  'awards',
    'eve-h2':           'What Does a Meeting at<br/>Timișoara Toastmasters Look Like?',
    'ben-h2':           'Why Do Our Members Benefit?',
    'ben-p':            'A proven system 100+ years in the making, applied weekly. Here\'s what you concretely develop as a Timișoara Toastmasters member.',
    'ben-c1-tag':       'Core Skill',
    'ben-c1-title':     'Public Speaking',
    'ben-c1-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Safe space to practice</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Weekly speeches</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Cheered on by peers</li>',
    'ben-c2-tag':       'Real Experience',
    'ben-c2-title':     'Leadership',
    'ben-c2-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Moderate, evaluate, timekeep</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Real roles every meeting</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Directly applicable skills</li>',
    'ben-c3-tag':       'Accelerated Growth',
    'ben-c3-title':     'Constructive Feedback',
    'ben-c3-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Evaluation after every speech</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>What worked, what to improve</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Visible, fast progress</li>',
    'ben-c4-tag':       '8 Educational Paths',
    'ben-c4-title':     'Pathways',
    'ben-c4-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>8 educational tracks</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Projects with clear objectives</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Management, leadership, communication</li>',
    'ben-c5-tag':       'Transformation',
    'ben-c5-title':     'Self-Confidence',
    'ben-c5-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Nervousness becomes energy</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Presence and authority on stage</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Real, visible transformation</li>',
    'ben-c6-tag':       'Real Connections',
    'ben-c6-title':     'Networking',
    'ben-c6-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>People from diverse fields</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>United by desire to grow</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Authentic, lasting network</li>',
    'ben-c7-tag':       'Challenge',
    'ben-c7-title':     'Competitions',
    'ben-c7-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>From club to international</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Test your limits under pressure</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>A transformative experience</li>',
    'ben-c8-tag':       'Own Curriculum',
    'ben-c8-title':     'Personal Growth',
    'ben-c8-desc':      '<li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>Track tailored to your goals</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>At your own pace, weekly</li><li class="flex items-start gap-1"><span class="text-white/60 flex-shrink-0">·</span>An investment in yourself</li>',
    'cta-btn1':         'Reserve your spot',
    'cta-btn2':         'View Meeting Schedule',

    /* ─ Cookies / Privacy / GDPR page ─ */
    'ck-hero-h1':       'Legal policy',
    'ck-hero-tags':     'Cookies &nbsp;·&nbsp; GDPR &nbsp;·&nbsp; Privacy',
    'ck-hero-updated':  'Last updated: <strong class="text-gray-600">November 2026</strong> &nbsp;·&nbsp; Timișoara Toastmasters Club',
    'ck-1-h2':          '1. What are cookies?',
    'ck-1-p1':          'Cookies are small text files stored on your device when you visit a website. They let the site remember your preferences, function correctly, and in some cases collect usage statistics.',
    'ck-1-p2':          'Besides classic cookies (stored in the browser), our site also uses <strong>localStorage</strong>, a similar mechanism, also in your browser, which doesn\'t expire automatically and isn\'t sent to the server with every request. Data in localStorage is accessible only to your browser, on your device.',
    'ck-1-p3':          'By continuing to browse <strong>timisoaratoastmasters.ro</strong>, you agree to the use of the storage described in this policy. If you don\'t agree, you can delete this data anytime from your browser settings or decline the consent banner.',
    'ck-2-h2':          '2. What we store in your browser',
    'ck-2-p1':          'The Timișoara Toastmasters site does not use tracking, advertising or behavioural analytics cookies. For visitors we only store functional preferences, directly in your browser, without sending them to our servers.',
    'ck-2-p2':          'We do not set session, authentication, advertising or remarketing cookies for visitors. The site\'s only cookies are for club administrators, after they log in: <code>tm_admin</code> (access to the statistics page, 7 days) and <code>decap_oauth_state</code> (logging in to the article editor, 10 minutes). Both are strictly necessary and are never set for visitors.',
    'ck-table-key':       'Stored key',
    'ck-table-pref':      'Preference',
    'ck-table-session':   'Until the tab is closed (sessionStorage)',
    'ck-row-tts-purpose': 'The reading speed chosen for the site\'s voice reader',
    'ck-row-theme-purpose': 'Whether you chose dark or light mode, so the site opens the same way next time',
    'ck-row-a11y-purpose': 'The accessibility settings you chose (text size, contrast, font, spacing, underlined links, animations)',
    'ck-row-teaser-purpose': 'Remembers that you have seen the Toasty assistant intro message, so it is not shown again during the same visit',
    'ck-toc-title':       'Contents',
    'ck-callout-title':   'Transparency',
    'ck-callout-text':    'We do not use advertising or tracking cookies and we never follow you from one site to another. We count visits anonymously, without cookies (section 3). The external services the site needs are described in section 5.',
    'ck-3-maps-h3':       'Google Maps',
    'ck-3-maps-p':        'On the Home, Contact and Links pages we show a Google Maps map with the meeting venue. The map loads from Google\'s servers, which may set their own cookies and may log your IP address. See the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.',
    'ck-6-li-email':      'Email:',
    'ck-table-type':      'Type',
    'ck-table-purpose':   'Purpose',
    'ck-table-duration':  'Duration',
    'ck-table-functional':'Functional',
    'ck-table-permanent': 'Permanent (until manually cleared)',
    'ck-row1-purpose':  'Remembers whether you accepted or declined the cookie banner, so it isn\'t shown again on every visit',
    'ck-row2-purpose':  'Your consent value (accepted / declined), used to enable or disable optional features',
    'ck-row3-purpose':  'The language you selected on the site (Romanian / English), remembered for future visits',
    'ck-row4-purpose':  'A local backup of the data you entered in the contact form, kept only in your browser, so you don\'t lose it if an error occurs',
    'ck-row4-duration': 'Permanent (until manually cleared or the form is submitted)',
    'ck-3-h2':          '5. Third-party services',
    'ck-3-p1':          'When you visit the site, your browser may automatically connect to a few external services required for the site to work technically. These services may store their own cookies, over which we have no direct control.',
    'ck-3-gf-h3':       'Google Fonts',
    'ck-3-gf-p':        'We use Google Fonts to display the site\'s typefaces (<em>Plus Jakarta Sans</em> and <em>Inter</em>). When the page loads, your browser makes a request to Google\'s servers, which may log your IP address. We have no access to this data. See <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google\'s Privacy Policy</a> for details.',
    'ck-3-toasty-h3':   'Toasty, AI Assistant (Anthropic Claude)',
    'ck-3-toasty-p':    'The site includes a conversational assistant called Toasty. When you send a message, the text is securely transmitted to the Anthropic Claude API to generate a reply. The conversation isn\'t saved on our servers after you close the session. Timișoara Toastmasters isn\'t the data controller for the processing done by Anthropic. See <a href="https://www.anthropic.com/privacy" target="_blank" rel="noopener noreferrer">Anthropic\'s Privacy Policy</a>. For statistics we only count how many messages are sent, never their content.',
    'ck-3-cloud-h3':    'Cloudinary',
    'ck-3-cloud-p':     'The images in the photo gallery are hosted on Cloudinary, a media management service. Cloudinary serves the images in an optimized way and doesn\'t store personal data about visitors. See <a href="https://cloudinary.com/privacy" target="_blank" rel="noopener noreferrer">Cloudinary\'s Policy</a>.',
    'ck-3-social-h3':   'Social networks',
    'ck-3-social-p':    'The buttons in the footer (Instagram, Facebook, LinkedIn, WhatsApp) are simple external links. They <strong>do not</strong> install cookies or trackers on our site. Once you visit one of these platforms, their own privacy policies apply:',
    'ck-3-social-li1':  'Instagram Policy',
    'ck-3-social-li2':  'Facebook / Meta Policy',
    'ck-3-social-li3':  'LinkedIn Policy',
    'ck-3-social-li4':  'WhatsApp Policy',
    'ck-4-h2':          '6. Your rights (GDPR)',
    'ck-4-p1':          'Under the <a href="https://legislatie.just.ro/Public/DetaliiDocumentAfis/201834" target="_blank" rel="noopener noreferrer">European GDPR Regulation (EU 2016/679)</a>, you have the following rights regarding your personal data:',
    'ck-4-li1':         '<strong>Right of access:</strong> you can request a copy of the data we hold about you',
    'ck-4-li2':         '<strong>Right to erasure:</strong> you can request the removal of your personal data',
    'ck-4-li3':         '<strong>Right to rectification:</strong> you can request correction of inaccurate data',
    'ck-4-li4':         '<strong>Right to portability:</strong> you can request your data in a structured, standard format',
    'ck-4-li5':         '<strong>Right to object:</strong> you can refuse the processing of your data in certain circumstances',
    'ck-4-li6':         '<strong>Right to withdraw consent:</strong> you can revoke your consent at any time, without affecting prior processing',
    'ck-4-p2':          'Data stored locally (cookie preferences, language and voice reader speed) stays <strong>only in your browser</strong> and you can delete it anytime from the browser. The visit statistics contain no data that identifies you, so we cannot link them to a person.',
    'ck-4-p3':          'To access, correct or delete the data you sent through the form, write to us at the address in section 8.',
    'ck-5-h2':          '7. Managing your preferences',
    'ck-5-p1':          'You can delete all data stored by the site anytime from your browser settings:',
    'ck-5-li1':         '<strong>Chrome / Edge:</strong> Settings → Privacy and security → Clear browsing data → Site data and cookies',
    'ck-5-li2':         '<strong>Firefox:</strong> Settings → Privacy and security → Cookies and site data → Clear data',
    'ck-5-li3':         '<strong>Safari:</strong> Preferences → Privacy → Manage site data → Remove all',
    'ck-5-li4':         '<strong>Samsung Internet:</strong> Settings → Privacy → Clear browsing data → Cookies and site data',
    'ck-5-p2':          'If you disable local storage, the cookie banner will reappear on every visit and your language preference will not be remembered. To be left out of the visit statistics, choose “Decline” in the banner or turn on <em>Global Privacy Control</em> in your browser.',
    'ck-6-h2':          '8. Contact',
    'ck-stats-h2':       '3. Visit statistics (no cookies)',
    'ck-stats-p1':       'To know which pages are useful and how people hear about the club, we count visits with our own system. It uses no cookies, stores nothing in your browser and is not Google Analytics or any advertising service. We only keep daily totals:',
    'ck-stats-li1':      'the page visited and the site you came from (for example google.com), without the rest of the address;',
    'ck-stats-li2':      'the device type (mobile, tablet, desktop) and the country, derived from the browser\'s request;',
    'ck-stats-li3':      'clicks to external sites (WhatsApp, social networks, map), grouped by platform;',
    'ck-stats-li4':      'an estimate of unique visitors: from the IP address and browser type we compute a cryptographic fingerprint, combined with a secret key that changes every day. The IP address is not stored, and the fingerprint cannot be linked to you or to your visits on other days.',
    'ck-stats-p2':       'The data is not used for advertising, is not sold and is not combined with other sources. The totals are kept for 13 months and then deleted automatically. The legal basis is our legitimate interest in improving the site (Art. 6(1)(f) GDPR).',
    'ck-stats-p3':       'If you choose <strong>“Decline”</strong> in the cookie banner, or your browser sends the <em>Global Privacy Control</em> or <em>Do Not Track</em> signal, your visits are not counted at all.',
    'ck-form-h2':        '4. Data sent through the form',
    'ck-form-p1':        'When you sign up for a meeting through the form on the site, we receive your name, email address and, if you fill them in, your phone number, the meeting date you chose and your message. We use them only to organise your visit and to reply to you.',
    'ck-form-p2':        'The data reaches the club by email and is also kept in a protected database that only club administrators can access. It is deleted automatically after 12 months, and immediately if you ask us to. The legal basis is your request to attend a meeting (Art. 6(1)(b) GDPR).',
    'ck-3-vercel-h3':    'Vercel (site hosting)',
    'ck-3-vercel-p':     'The site is hosted on Vercel. Like any web server, Vercel technically processes your IP address to deliver the pages and for security. See the <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel Privacy Policy</a>.',
    'ck-3-upstash-h3':   'Upstash (database)',
    'ck-3-upstash-p':    'The visit statistics totals and the form submissions are stored in an Upstash Redis database hosted in the European Union (Frankfurt). See the <a href="https://upstash.com/trust/privacy.pdf" target="_blank" rel="noopener noreferrer">Upstash Privacy Policy</a>.',
    'ck-3-resend-h3':    'Resend (email)',
    'ck-3-resend-p':     'The sign-up confirmation email and the notification to the club are sent through Resend, which receives only the data needed to send the email. See the <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Resend Privacy Policy</a>.',
    'ck-6-p1':          'For questions about this policy or your personal data, you can reach us through:',
    'ck-6-li1':         'The contact form',
    'ck-6-li1b':        'on the site',
    'ck-6-li2':         'Our social media pages (Instagram, Facebook, LinkedIn)',
    'ck-6-p2':          'This policy may be updated periodically. The date of the last change is shown in the page header.',
    'ck-back-link':     'Back to the home page',

    /* ─ Meta / titles ─ */
    'home-title':      'Public Speaking in Timișoara | Timișoara Toastmasters',
    'home-desc':       'The first Toastmasters club in Romania, active for 17 years. Wednesday evening meetings in Timișoara: public speaking, leadership, feedback. Free to attend as a guest.',
    'home-og-title':   'Public Speaking in Timișoara | Timișoara Toastmasters',
    'home-og-desc':    'The first Toastmasters club in Romania. Join as a free guest on Wednesday evening and practice public speaking with an active community.',
    'contact-title':   'Join as a Guest | Timișoara Toastmasters',
    'contact-desc':    'Sign up as a free guest at Timișoara Toastmasters. Meetings Wednesday 19:30-21:00, ASIROM Building. Pick a date and we\'ll contact you within 24 hours.',
    'contact-og-title':'Join as a Guest | Timișoara Toastmasters',
    'contact-og-desc': 'Join a free Toastmasters meeting in Timișoara as a guest. Wednesday 19:30-21:00 in the ASIROM Building.',
    'about-title':     'About Us | Timișoara Toastmasters',
    'about-desc':      'The first Toastmasters club in Romania: 17 years, 200+ members, 1,200+ speeches. Values, team, and meeting structure. Join us on Wednesday evening in Timișoara.',
    'about-og-title':  'Public Speaking in Timișoara | Timișoara Toastmasters',
    'about-og-desc':   'The first Toastmasters club in Romania, with 17 years of activity and 200+ members. Wednesday evenings in Timișoara: free entry for visitors.',
    'gallery-title':   'Photo Gallery Toastmasters Timișoara | Club Moments',
    'gallery-desc':    'Photos from Timișoara Toastmasters meetings and events, the oldest public speaking club in Romania. Join as a guest on Wednesday evening.',
    'gallery-og-title':'Photo Gallery Toastmasters Timișoara',
    'gallery-og-desc': 'Photos from Timișoara Toastmasters meetings and events. Over 17 years of moments captured.',
    'cookies-title':   'Cookie Policy | Timișoara Toastmasters',
    'cookies-desc':    'Timișoara Toastmasters cookie, privacy and GDPR policy: what data we store, which third-party services we use, and how to exercise your rights.',
    'cookies-og-title':'Cookie Policy | Timișoara Toastmasters',
    'cookies-og-desc': 'Timișoara Toastmasters cookie, privacy and GDPR policy.',
    '404-title':       'Page Not Found | Timișoara Toastmasters',

    /* ─ Nav / shared extras ─ */
    'search-ph':          'Search…',
    'search-ph-mobile':   'Search the site…',
    'search-results-aria':'Search results',
    'search-open-aria':   'Search the site',
    'tts-aria':           'Read the page (Alt+T)',
    'menu-open':          'Open menu',
    'menu-close':         'Close menu',
    'nav-cta-arrow':      'Join a meeting →',

    /* ─ Shared widgets: meeting card / contact form / transport ─ */
    'next-meeting-label':  'Next meeting ·',
    'find-us-label':       'Where to find us?',
    'venue-address':       'Piața Consiliul Europei no. 1, Timișoara',
    'venue-name-floor':    'ASIROM Building, 8th Floor',
    'venue-link-full':     'ASIROM Building, 8th Floor<span class="hidden sm:inline">, Piața Consiliul Europei no. 1</span>',
    'form-response-24h':   'Response within 24h',
    'form-error-msg':      'An error occurred. Try again or message us on <a href="https://www.facebook.com/timisoara.toastmasters" target="_blank" class="font-semibold underline">Facebook</a>.',
    'form-privacy-line':   '<svg class="w-3.5 h-3.5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg><span>No spam. Your details are used exclusively to confirm your attendance.</span>',
    'how-to-get-here':     'How to get here',
    'by-car-label':        'By Car',
    'by-car-sub':          'Public parking nearby',
    'public-transport-label': 'Public Transport',
    'bus-stop-link':       'Piața Consiliul Europei Station',
    'tc-car':              'Car',
    'tc-transit':          'Public transport',
    'tc-walk':             'Walk',
    'tc-ride':             'Ride sharing',
    'pe-jos-label':        'On Foot',
    'pe-jos-sub':          'From key spots in the centre',
    'walk-maps':           'Route',
    'ride-sub':            'Destination: ASIROM Building Timișoara',
    'transit-hint':        'Tap a line to see its route',
    'tram-label':          'Tram',
    'trolley-label':       'Trolleybus',
    'bus-label':           'Bus',
    'copy-addr':           'Copy address',
    'timpark-badge':       'Free next to the building',
    'transit-walk-badge':  '≤ 4 min walk',
    'stpt-schedules':      'Official STPT timetables',
    'parking-note':        'All within a 7-min walk',
    'meeting-lang-ro':     'Meeting in Romanian',
    'meeting-lang-en':     'Meeting in English',
    'bus-route-close':     'Close',
    'bus-route-schedule':  'See full schedule',
    'rev-platform-aria':   'Review platform',
    'rev-badge-src':    'from 60+ reviews',
    'rev-badge-on':     'on Google and Facebook',
    'rev-stars-aria':      '5 stars',
    'rev-prev-aria':       'Previous review',
    'rev-next-aria':       'Next review',
    'rev-label':           'Review ',
    'cal-prev-month':      'Previous month',
    'cal-next-month':      'Next month',
    'venue-iframe-title':  'ASIROM Building Timișoara',
    'cal-select-date-ph':  'Select a date from the calendar',
    'msg-placeholder':     'I\'m interested in coming as a guest to a meeting…',
    'bus-line-1-aria':     'Line 1 stops',
    'bus-line-2-aria':     'Line 2 stops',
    'bus-line-4-aria':     'Line 4 stops',
    'bus-line-5-aria':     'Line 5 stops',
    'bus-line-7-aria':     'Line 7 stops',
    'bus-line-11-aria':    'Line 11 stops',
    'bus-line-14-aria':    'Line 14 stops',
    'bus-line-16-aria':    'Line 16 stops',
    'bus-line-17-aria':    'Line 17 stops',
    'bus-line-18-aria':    'Line 18 stops',
    'bus-line-5c-aria':    'Line 5c stops',
    'bus-line-13-aria':    'Line 13 stops',
    'bus-line-e1-aria':    'Line E1 stops',
    'bus-line-e2-aria':    'Line E2 stops',
    'bus-line-e4b-aria':   'Line E4b stops',
    'bus-line-e6-aria':    'Line E6 stops',
    'back-to-top-aria':    'Back to top',

    /* ─ Index: testimonials ─ */
    'testi-1':  '“Today I attended my first Toastmasters meeting, what a wonderful team. I didn\'t know any of the members, I found the event by chance on Facebook and joined. Now I can honestly say I can\'t wait for the next meetings! Everything was great, I felt wonderful and I also learned a lot. I picked up something from everyone. Highly recommended to anyone interested in growing personally and professionally. I can\'t express how glad I am I didn\'t skip the meeting, I left with a lot of useful information and a different energy and perspective. Thank you so much for everything, Toastmasters!”',
    'testi-2':  '“Timișoara Toastmasters is the place where I learned it\'s normal to make mistakes, both as a leader and as a public speaker. What matters is persevering to become better, professionally and personally. For me, this is home.”',
    'testi-4':  '“I\'m grateful for the wonderful people without whom I don\'t know if I would have overcome my biggest fear of public speaking. Here I found the courage and support that helped me grow in the art of speaking.”',
    'testi-5':  '“If you want a place where you can learn to speak in public, get rid of stage fright and, last but not least, feel like part of a family, this is the right place.”',
    'testi-6':  '“I really enjoyed the atmosphere and how well everything was organized. I appreciated that newcomers were made to feel welcome and included, including small details like name cards, which made interacting easier. I\'ve already attended a few meetings, both in Romanian and in English, and I like that there\'s always a flow of new people. Every time you get the chance to meet different people and learn something new. I don\'t feel I\'m in a position to suggest improvements because everything seems very well thought out.”',
    'testi-7':  '“Timișoara Toastmasters Club is the first Toastmasters club founded in Romania. Here I had the chance to meet competent and motivated people. An ideal place for personal and professional development. Toastmasters is the ideal environment where theory meets practice.”',
    'testi-8':  '“Since joining Toastmasters, I feel I\'ve taken a step closer to my life\'s mission. I\'m confident speaking in public. I\'m learning how to craft speeches with impact, I feel my voice is finally being heard.”',
    'testi-9':  '“A club where you can practice public speaking every week without worry and without being judged. A place where you meet ambitious new friends, get inspired by their stories, and where volunteering feels right at home.”',
    'testi-10': '“Timișoara Toastmasters is the place where you develop your communication and leadership skills and end up gaining even more. The atmosphere is friendly, people genuinely support you, and the meetings help you become more self-aware and grow for real. One valuable aspect is the community: here you can expand your network and make friends who stand by you on your growth journey. I recommend it with confidence!”',

    /* ─ Despre noi: meeting structure ─ */
    'eve-tab1-short':   'Prepared',
    'eve-tab1-long':    'Prepared<br>Speeches',
    'eve-tab2-short':   'Impromptu',
    'eve-tab2-long':    'Impromptu<br>Speeches',
    'eve-tab3-short':   'Feedback',
    'eve-tab3-long':    'Structured<br>Feedback',
    'eve-eyebrow1':     'First Part',
    'eve-eyebrow2':     'Second Part',
    'eve-eyebrow3':     'Last Part',
    'eve-panel1-title': 'Prepared Speeches',
    'eve-panel1-body':  'Members deliver prepared speeches from the Pathways program, each with clear communication goals and a well-defined structure. From introductory speeches to complex presentations with data and arguments.',
    'eve-panel2-title': 'Impromptu Speeches',
    'eve-panel2-body':  'You get a topic and 2 minutes to speak about it. Excellent for developing quick thinking and spontaneity in front of an audience.',
    'eve-panel3-title': 'Structured Feedback',
    'eve-panel3-body':  'Every speech gets detailed feedback from a designated evaluator: what worked well and what can be improved. Concrete feedback you can apply as soon as the next meeting.',

    /* ─ Despre noi: value / benefit card aria-labels ─ */
    'aria-val-1': 'Integrity – click for details',
    'aria-val-2': 'Respect – click for details',
    'aria-val-3': 'Service – click for details',
    'aria-val-4': 'Excellence – click for details',
    'aria-ben-1': 'Public Speaking – click for details',
    'aria-ben-2': 'Leadership – click for details',
    'aria-ben-3': 'Constructive Feedback – click for details',
    'aria-ben-4': 'Pathways – click for details',
    'aria-ben-5': 'Self-Confidence – click for details',
    'aria-ben-6': 'Networking – click for details',
    'aria-ben-7': 'Competitions – click for details',
    'aria-ben-8': 'Personal Growth – click for details',
    'ben-toggle-label': 'Show all benefits',

    /* ─ Despre noi: leadership team ─ */
    'team-h2':   'Who\'s on the club\'s leadership team?',
    'team-p':    'The team that organizes, coordinates, and inspires the club every week.',
    'role-president':      'President',
    'role-vp-ed-short':    'VP Education',
    'role-vp-ed-long':     'VP of Education',
    'role-vp-mem-short':   'VP Members',
    'role-vp-mem-long':    'VP of Members',
    'role-vp-pr-short':    'VP Public Relations',
    'role-vp-pr-long':     'VP of Public Relations',
    'role-secretary':      'Secretary',
    'role-treasurer':      'Treasurer',
    'role-sergeant':       'Sergeant at Arms',
    'role-past-president': 'Immediate Past President',
    'role-former-president':'Former President',
    'team-li-president-1': '<span class="text-white/80 flex-shrink-0">•</span>Leads and coordinates the club\'s meetings',
    'team-li-president-2': '<span class="text-white/80 flex-shrink-0">•</span>Develops the leadership team and supports members',
    'team-li-president-3': '<span class="text-white/80 flex-shrink-0">•</span>Sets the club\'s strategic direction and vision',
    'team-li-vped-1':      '<span class="text-white/80 flex-shrink-0">•</span>Coordinates the club\'s educational program',
    'team-li-vped-2':      '<span class="text-white/80 flex-shrink-0">•</span>Plans speeches and meeting roles',
    'team-li-vped-3':      '<span class="text-white/80 flex-shrink-0">•</span>Supports members\' development and progress',
    'team-li-vpmem-1':     '<span class="text-white/80 flex-shrink-0">•</span>Recruits and onboards new members',
    'team-li-vpmem-2':     '<span class="text-white/80 flex-shrink-0">•</span>Stays in touch with members and offers support',
    'team-li-vpmem-3':     '<span class="text-white/80 flex-shrink-0">•</span>Recognizes contributions and motivates member involvement',
    'team-li-vppr-1':      '<span class="text-white/80 flex-shrink-0">•</span>Promotes the club on social media and in the community',
    'team-li-vppr-2':      '<span class="text-white/80 flex-shrink-0">•</span>Develops partnerships and relationships with external organizations',
    'team-li-vppr-3':      '<span class="text-white/80 flex-shrink-0">•</span>Manages the club\'s communication and public image',
    'team-li-sec-1':       '<span class="text-white/80 flex-shrink-0">•</span>Manages the club\'s documents and meeting minutes',
    'team-li-sec-2':       '<span class="text-white/80 flex-shrink-0">•</span>Keeps records of meetings and board decisions',
    'team-li-sec-3':       '<span class="text-white/80 flex-shrink-0">•</span>Handles the club\'s correspondence and archive',
    'team-li-tres-1':      '<span class="text-white/80 flex-shrink-0">•</span>Manages and administers the club\'s finances',
    'team-li-tres-2':      '<span class="text-white/80 flex-shrink-0">•</span>Prepares the annual budget and financial reports',
    'team-li-tres-3':      '<span class="text-white/80 flex-shrink-0">•</span>Ensures financial transparency and compliance with the organization\'s financial procedures',
    'team-li-serg-1':      '<span class="text-white/80 flex-shrink-0">•</span>Maintains order and discipline during meetings',
    'team-li-serg-2':      '<span class="text-white/80 flex-shrink-0">•</span>Ensures club meetings run smoothly',
    'team-li-serg-3':      '<span class="text-white/80 flex-shrink-0">•</span>Supports role-takers and members whenever needed',
    'team-li-past-1':      '<span class="text-white/80 flex-shrink-0">•</span>Provides continuity and guidance to the leadership team',
    'team-li-past-2':      '<span class="text-white/80 flex-shrink-0">•</span>Supports the club\'s long-term strategic development',
    'team-li-past-3':      '<span class="text-white/80 flex-shrink-0">•</span>Serves as a mentor and resource for the club\'s leaders',

    /* ─ Galerie ─ */
    'gal-tab-meetings':       'Meetings',
    'gal-tab-contests-short': 'Events',
    'gal-tab-contests-long':  'Events',
    'gal-tab-social-short':   'Social',
    'gal-tab-social-long':    'Socializing',
    'gal-empty':              'Photos will be added soon.',
    'gal-more-fb':            'More photos on Facebook',
    'gal-more-ig':            'More photos on Instagram',
    'gal-show-more':          'Show more',
    'gal-show-less':          'Show less',
    'gal-hero-h1':            'Photo gallery<br class="md:hidden"/> <span class="text-gold">from club life</span>',
    'gal-cta-h2':             'Want to be in <span class="text-gold">the next album?</span>',
    'gal-cta-p':              'Come to a meeting, Wednesdays from 19:30 in the ASIROM Building. Entry is free, and we also post the photos on Facebook and Instagram.',
    'gal-moments-h2':         'Recent moments',
    'gal-moments-p':          'A quick look through our latest meetings.',
    'gal-follow-h2':          'Follow us for updates',
    'gal-follow-p':           'We share photos and club news on our social channels.',
    'gal-event-prev-aria':    'Previous event',
    'gal-event-next-aria':    'Next event',
    'gal-view-photo-aria':    'View photo',
    'gal-fullscreen-aria':        'Fullscreen',
    'gal-fullscreen-exit-aria':   'Exit fullscreen',
    'gal-meeting-prev-aria':      'Previous meeting',
    'gal-meeting-next-aria':      'Next meeting',
    'gal-photo-prev-aria':        'Previous photo',
    'gal-photo-next-aria':        'Next photo',
    'gal-download-aria':          'Download photo',
    'gal-lightbox-close-aria':    'Close',

    /* ─ Cookies page: address block ─ */
    'cookies-contact-block': '<strong>Timișoara Toastmasters Club</strong><br/>ASIROM Building, 8th Floor, Piața Consiliul Europei no. 1, Timișoara, Romania',

    /* ─ 404 page ─ */
    '404-h1':            'Page Not Found',
    '404-p1':             'The speech you\'re looking for isn\'t here.',
    '404-p2':             'But maybe you\'ll find something better on the home page.',
    '404-btn-home':       'Back Home',
    '404-btn-guest':      'Join as a Guest',
    '404-quicknav-aria':  'Quick navigation',

    /* ─ Links (link-in-bio page) ─ */
    'lk-title':    'Links | Timișoara Toastmasters',
    'lk-desc':     'All Timișoara Toastmasters links: join as a guest, the WhatsApp community, Instagram, Facebook, LinkedIn and where we meet.',
    'lk-share':    'Share this page',
    'lk-hero-h':   'Come to your first meeting',
    'lk-hero-p':   'Join as a free guest and get a feel for our club.',
    'lk-next':     'Next meeting',
    'lk-map':      'Map: ASIROM Building, Timișoara. Opens Google Maps',
    'lk-cta':      'Save your free seat',
    'lk-where':    'Where to find us',
    'lk-venue':    'ASIROM Building, 8th floor',
    'lk-street':   '1 Consiliul Europei Sq. →',
    'lk-when':     'Schedule',
    'lk-day':      'Wednesday',
    'lk-wa-t':     'WhatsApp community',
    'lk-wa-s':     'Meeting and event announcements',
    'lk-gal-t':    'Photo gallery',
    'lk-site-t':   'Official website',
  };

  /* ── Engine ── */
  var LANG_KEY = 'tmt_lang';

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'ro');

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      /* Capture original innerHTML once */
      if (!el.hasAttribute('data-orig')) {
        el.setAttribute('data-orig', el.innerHTML);
      }
      if (lang === 'en') {
        var val = T[el.dataset.i18n];
        if (val !== undefined) {
          /* Use innerHTML when translation contains HTML tags */
          if (/<[a-zA-Z]/.test(val)) el.innerHTML = val;
          else el.textContent = val;
        }
      } else {
        el.innerHTML = el.getAttribute('data-orig');
      }
    });

    /* Placeholders */
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      if (!el.hasAttribute('data-orig-ph')) {
        el.setAttribute('data-orig-ph', el.placeholder);
      }
      el.placeholder = lang === 'en'
        ? (T[el.dataset.i18nPh] || el.getAttribute('data-orig-ph'))
        : el.getAttribute('data-orig-ph');
    });

    /* Aria-labels */
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      if (!el.hasAttribute('data-orig-aria')) {
        el.setAttribute('data-orig-aria', el.getAttribute('aria-label') || '');
      }
      el.setAttribute('aria-label', lang === 'en'
        ? (T[el.dataset.i18nAria] || el.getAttribute('data-orig-aria'))
        : el.getAttribute('data-orig-aria'));
    });

    /* Title attribute (tooltips) */
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      if (!el.hasAttribute('data-orig-title')) {
        el.setAttribute('data-orig-title', el.getAttribute('title') || '');
      }
      el.setAttribute('title', lang === 'en'
        ? (T[el.dataset.i18nTitle] || el.getAttribute('data-orig-title'))
        : el.getAttribute('data-orig-title'));
    });

    /* Meta content (title/description tags) */
    document.querySelectorAll('[data-i18n-content]').forEach(function (el) {
      if (!el.hasAttribute('data-orig-content')) {
        el.setAttribute('data-orig-content', el.getAttribute('content') || '');
      }
      el.setAttribute('content', lang === 'en'
        ? (T[el.dataset.i18nContent] || el.getAttribute('data-orig-content'))
        : el.getAttribute('data-orig-content'));
    });

    /* Language glide switch (navbar + mobile menu): on = English */
    document.querySelectorAll('[data-lang-switch]').forEach(function (b) {
      b.setAttribute('aria-checked', String(lang === 'en'));
    });

    /* Lang button active state */
    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      var active = btn.dataset.lang === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  /* Page scripts that ran before this file may have wrapped setLang to re-render
     their own widgets (calendar, gallery, reviews); keep them and call them after
     the language is applied. */
  var pageHooks = window.setLang;
  function runPageHooks(lang) {
    if (typeof pageHooks === 'function') {
      try { pageHooks(lang); } catch (e) { /* a broken widget must not block the switch */ }
    }
  }

  window.setLang = function (lang) {
    localStorage.setItem(LANG_KEY, lang);
    applyLang(lang);
    runPageHooks(lang);
  };

  /* ── Helpers for inline JS that sets text/aria dynamically (menus, carousels) ── */
  window.tmtLang = function () {
    return document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ro';
  };
  window.tmtStr = function (ro, en) {
    return window.tmtLang() === 'en' ? en : ro;
  };
  window.tmtMenuLabel = function (isOpen) {
    return isOpen ? window.tmtStr('Închide meniu', 'Close menu') : window.tmtStr('Deschide meniu', 'Open menu');
  };

  function initLang() {
    var lang = localStorage.getItem(LANG_KEY) || 'ro';
    applyLang(lang);
    runPageHooks(lang);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLang);
  } else {
    initLang();
  }

})();

// Form fields: the browser's own "please fill out this field" messages are replaced with ones in the
// site's language (Romanian or English). They are cleared as soon as the visitor types.
(function () {
  var msg = function (el) {
    var v = el.validity, t = window.tmtStr || function (ro) { return ro; };
    if (v.valueMissing) return el.type === 'checkbox' ? t('Bifează această căsuță ca să continui.', 'Please tick this box to continue.') : t('Completează acest câmp, te rog.', 'Please fill in this field.');
    if (v.typeMismatch && el.type === 'email') return t('Scrie o adresă de e-mail validă (de exemplu nume@exemplu.ro).', 'Please enter a valid e-mail address (for example name@example.com).');
    if (v.typeMismatch || v.patternMismatch) return t('Verifică ce ai scris aici.', 'Please check what you wrote here.');
    if (v.tooShort) return t('Scrie puțin mai mult aici.', 'Please write a little more here.');
    return '';
  };
  document.addEventListener('invalid', function (e) {
    var el = e.target;
    if (!el || !el.setCustomValidity) return;
    el.setCustomValidity('');
    if (!el.validity.valid) el.setCustomValidity(msg(el));
  }, true);
  document.addEventListener('input', function (e) { if (e.target && e.target.setCustomValidity) e.target.setCustomValidity(''); }, true);
  document.addEventListener('change', function (e) { if (e.target && e.target.setCustomValidity) e.target.setCustomValidity(''); }, true);
})();
