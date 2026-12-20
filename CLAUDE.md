# Timișoara Toastmasters: site and MyToast

The public site (home.html, contact.html, blog...) and MyToast, the members' platform (/mytoast: dashboard.html,
dashboard.js, dashboard-*.js, api/dash.js, the /admin tools). Hosted on Vercel; `main` is the live site.

## Toasty learns every MyToast change

Toasty answers members' questions inside MyToast from `content/mytoast-guide.md`
(api/_lib/mytoast-toasty.js, action `toasty` in api/dash.js, panel in dashboard-toasty.js).

**Every change to MyToast that members or officers can see updates `content/mytoast-guide.md` in the same commit:**
- the page section it belongs to: what the button or field is called, the steps, who is allowed (member, officer,
  VPE, VPM, admin...);
- a dated line at the top of „Noutăți”;
- a new page, tab or /admin tool gets its own section, with its `#route` or `/admin/...` link.

Write it in Romanian, the way the UI names things. Describe only what the code does; leave out secrets and members' data.
Pure fixes or styling that change nothing for the user need no entry.

What Toasty reads from the code by itself, on every deploy: the menu (ROUTES and the Unelte links in dashboard.js)
and each officer's MyToast (dashboard-roles.js). `npm run build` runs scripts/check-toasty-guide.mjs, which warns
when a page is missing from the guide or MyToast changed after the guide did.

The Toasty on the public site (api/chat.js, toasty.js) is a separate assistant for visitors.
