// The six current Pathways paths: levels, required projects and electives, as on toastmasters.org
// ("Paths and Projects", each path's page under /pathways-overview/). Used by MyToast (window.TM_PATHWAYS)
// and by the server (require), for the project-by-project progress in "Parcursul meu".
(function (root) {
  var L1 = { title: 'Mastering Fundamentals', required: ['Ice Breaker', 'Writing a Speech with Purpose', 'Introduction to Vocal Variety and Body Language', 'Evaluation and Feedback'], electives: [], choose: 0 };
  var L3_ELECTIVES = ['Active Listening', 'Connect with Storytelling', 'Connect with Your Audience', 'Creating Effective Visual Aids', 'Deliver Social Speeches', 'Effective Body Language', 'Focus on the Positive', 'Inspire Your Audience', 'Know Your Sense of Humor', 'Make Connections Through Networking', 'Prepare for an Interview', 'Understanding Vocal Variety', 'Using Descriptive Language', 'Using Presentation Software', 'Researching and Presenting'];
  var L4_ELECTIVES = ['Building a Social Media Presence', 'Create a Podcast', 'Manage Online Meetings', 'Manage Projects Successfully', 'Managing a Difficult Audience', 'Public Relations Strategies', 'Question-and-Answer Session', 'Write a Compelling Blog'];
  var L5_ELECTIVES = ['Ethical Leadership', 'High Performance Leadership', 'Leading in Your Volunteer Organization', 'Lessons Learned', 'Moderate a Panel Discussion', 'Prepare to Speak Professionally'];
  var MENTORING = 'Introduction to Toastmasters Mentoring';
  // An elective list without the projects the path already requires
  var minus = function (list, req) { return list.filter(function (p) { return req.indexOf(p) < 0; }); };
  function path(code, l2, l3, l4, l5) {
    return {
      code: code,
      levels: [
        L1,
        { title: 'Learning Your Style', required: l2.concat([MENTORING]), electives: [], choose: 0 },
        { title: 'Increasing Knowledge', required: [l3], electives: minus(L3_ELECTIVES, l2), choose: 2 },
        { title: 'Building Skills', required: [l4], electives: minus(L4_ELECTIVES, [l4]), choose: 1 },
        { title: 'Demonstrating Expertise', required: [l5, 'Reflect on Your Path'], electives: minus(L5_ELECTIVES, [l5]), choose: 1 },
      ],
    };
  }
  var PATHS = {
    'Dynamic Leadership': path('DL', ['Understanding Your Leadership Style', 'Understanding Your Communication Style'], 'Negotiate the Best Outcome', 'Manage Change', 'Lead in Any Situation'),
    'Engaging Humor': path('EH', ['Know Your Sense of Humor', 'Connect with Your Audience'], 'Engage Your Audience With Humor', 'The Power of Humor in an Impromptu Speech', 'Deliver Your Message With Humor'),
    'Motivational Strategies': path('MS', ['Understanding Your Communication Style', 'Active Listening'], 'Understanding Emotional Intelligence', 'Motivate Others', 'Team Building'),
    'Persuasive Influence': path('PI', ['Understanding Your Leadership Style', 'Active Listening'], 'Understanding Conflict Resolution', 'Leading in Difficult Situations', 'High Performance Leadership'),
    'Presentation Mastery': path('PM', ['Understanding Your Communication Style', 'Effective Body Language'], 'Persuasive Speaking', 'Managing a Difficult Audience', 'Prepare to Speak Professionally'),
    'Visionary Communication': path('VC', ['Understanding Your Leadership Style', 'Understanding Your Communication Style'], 'Develop a Communication Plan', 'Communicate Change', 'Develop Your Vision'),
  };
  // Level 1 is the same on every path: a project done there counts on any path
  var key = function (pathName, level, project) { return (+level === 1 ? '*' : pathName) + '|' + level + '|' + project; };
  // "Icebreaker", "ice breaker", "Ice-Breaker (Level 1)" -> the same letters
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z]/g, ''); };
  // The project a free-typed name (agenda, speech form) means, within a level of a path
  function match(pathName, level, text) {
    var p = PATHS[pathName], t = norm(text);
    if (!t || t.length < 5) return '';
    var lv = p ? p.levels[level - 1] : level === 1 ? L1 : null;
    if (!lv) return '';
    var all = lv.required.concat(lv.electives);
    return all.filter(function (x) { return norm(x) === t; })[0] || all.filter(function (x) { var n = norm(x); return n.length >= 8 && (n.indexOf(t) >= 0 || t.indexOf(n) >= 0); })[0] || '';
  }
  var api = { PATHS: PATHS, NAMES: Object.keys(PATHS), L1: L1, key: key, match: match, norm: norm };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TM_PATHWAYS = api;
})(typeof window !== 'undefined' ? window : this);
