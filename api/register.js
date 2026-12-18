const crypto = require('crypto');
const store = require('./_lib/store');
const CLUB = require('../club.config.js');

const ALLOWED_ORIGINS = require('../club.config.js').origins;
function corsOrigin(req) {
  const origin = req.headers.origin || '';
  return ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', corsOrigin(req));
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prenume, nume, email, telefon, sedinta, mesaj, _hp } = req.body || {};

  /* honeypot: bots fill hidden field, humans leave it empty */
  if (_hp) return res.status(200).json({ ok: true });

  if (!prenume || !prenume.trim()) {
    return res.status(400).json({ error: 'Prenumele este obligatoriu.' });
  }
  if (!email || !email.trim() || !isValidEmail(email.trim())) {
    return res.status(400).json({ error: 'Adresă de email invalidă.' });
  }

  // Keep a copy for /admin/stats (deleted automatically after 12 months), before the email goes out
  // so a failed email never loses a submission.
  try {
    const id = crypto.randomUUID();
    const clip = (v, n) => String(v || '').trim().slice(0, n);
    const record = {
      id, ts: Date.now(),
      prenume: clip(prenume, 80), nume: clip(nume, 80), email: clip(email, 160),
      telefon: clip(telefon, 40), sedinta: clip(sedinta, 80), mesaj: clip(mesaj, 2000),
    };
    await store.pipeline([
      ['SET', store.k('reg:' + id), JSON.stringify(record), 'EX', store.REG_TTL],
      ['ZADD', store.k('reg:index'), record.ts, id],
      ...store.eventCmds('reg'),
    ]);
  } catch (err) {
    console.error('Register store error:', err.message);
  }

  const apiKey    = process.env.RESEND_API_KEY;
  const clubEmail = process.env.CLUB_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || `${CLUB.name} <${CLUB.noreply}>`;

  if (!apiKey || !clubEmail) {
    console.error('Missing RESEND_API_KEY or CLUB_EMAIL env vars');
    return res.status(500).json({ error: 'Server configuration error.' });
  }

  const numeComplet  = [prenume.trim(), (nume || '').trim()].filter(Boolean).join(' ');
  const dataTrimisat = new Date().toLocaleString('ro-RO', { timeZone: CLUB.timeZone });

  const row = (label, value) => value
    ? `<tr>
        <td style="padding:8px 12px;background:#f8f9fa;font-weight:600;width:150px;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:8px 12px;border-bottom:1px solid #e9ecef;">${escapeHtml(value)}</td>
       </tr>`
    : '';

  const mesajHtml = escapeHtml(mesaj || '').replace(/\n/g, '<br>');

  const html = `
<!DOCTYPE html>
<html lang="ro">
<head><meta charset="UTF-8"/></head>
<body style="font-family:Inter,Arial,sans-serif;background:#f4f6f8;margin:0;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
    <div style="background:#004165;padding:20px 24px;">
      <div style="color:#fff;font-size:17px;font-weight:700;">${escapeHtml(CLUB.name)}</div>
      <div style="color:#F2DF74;font-size:12px;margin-top:2px;">Cerere nouă de vizită</div>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 16px;color:#374151;font-size:15px;">
        <strong>${escapeHtml(numeComplet)}</strong> vrea să vină la o ședință.
      </p>
      <table style="border-collapse:collapse;width:100%;font-size:14px;color:#374151;">
        ${row('Nume', numeComplet)}
        ${row('Email', email.trim())}
        ${row('Telefon', telefon)}
        ${row('Ședința dorită', sedinta)}
        ${mesaj ? `<tr><td style="padding:8px 12px;background:#f8f9fa;font-weight:600;width:150px;vertical-align:top;">Mesaj</td><td style="padding:8px 12px;border-bottom:1px solid #e9ecef;">${mesajHtml}</td></tr>` : ''}
      </table>
      <div style="margin-top:20px;padding:12px 16px;background:#f0f7ff;border-left:3px solid #004165;border-radius:4px;font-size:13px;color:#374151;">
        Răspunde direct la acest email — reply-to e setat la adresa vizitatorului.
      </div>
    </div>
    <div style="padding:12px 24px;background:#f8f9fa;font-size:11px;color:#9ca3af;text-align:center;">
      ${CLUB.domain} · ${dataTrimisat}
    </div>
  </div>
</body>
</html>`;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method:  'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        from:     fromEmail,
        to:       [clubEmail],
        reply_to: email.trim(),
        subject:  `Cerere vizită: ${numeComplet}${sedinta ? ' · ' + sedinta : ''}`,
        html,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Resend error:', err);
      return res.status(500).json({ error: 'Email error', detail: err });
    }

    const confirmHtml = `
<!DOCTYPE html>
<html lang="ro">
<head><meta charset="UTF-8"/></head>
<body style="font-family:Inter,Arial,sans-serif;background:#f4f6f8;margin:0;padding:24px;">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
    <div style="background:#004165;padding:20px 24px;">
      <div style="color:#fff;font-size:17px;font-weight:700;">${escapeHtml(CLUB.name)}</div>
      <div style="color:#F2DF74;font-size:12px;margin-top:2px;">Confirmare înregistrare</div>
    </div>
    <div style="padding:28px 24px;">
      <p style="margin:0 0 12px;color:#374151;font-size:15px;">Bună ${escapeHtml(prenume.trim())},</p>
      <p style="margin:0 0 20px;color:#374151;font-size:15px;">Am primit cererea ta și te vom contacta în <strong>24–48 de ore</strong> cu toate detaliile.</p>
      <div style="background:#f0f7ff;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
        <div style="color:#004165;font-weight:700;font-size:13px;margin-bottom:10px;">DETALII ȘEDINȚĂ</div>
        <div style="color:#374151;font-size:14px;line-height:1.8;">
          📅 <strong>${escapeHtml(CLUB.meeting.when.split(',')[0])}</strong>, ${CLUB.meeting.time}–${CLUB.meeting.end}<br/>
          📍 <strong>${escapeHtml(CLUB.venue.building)}</strong>, ${escapeHtml(CLUB.venue.floor)}, ${escapeHtml(CLUB.venue.address)}<br/>
          🎟️ Intrare <strong>liberă</strong> pentru vizitatori
          ${sedinta ? `<br/>📌 Data selectată: <strong>${escapeHtml(sedinta)}</strong>` : ''}
        </div>
      </div>
      <p style="margin:0;color:#6b7280;font-size:13px;">Ai întrebări? Scrie-ne pe <a href="${CLUB.links.facebook}" style="color:#004165;">Facebook</a> sau răspunde direct la acest email.</p>
    </div>
    <div style="padding:12px 24px;background:#f8f9fa;font-size:11px;color:#9ca3af;text-align:center;">
      ${CLUB.domain} · ${dataTrimisat}
    </div>
  </div>
</body>
</html>`;

    await fetch('https://api.resend.com/emails', {
      method:  'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        from:    fromEmail,
        to:      [email.trim()],
        // the email says „răspunde direct”: the reply goes to the club's inbox, not to the sender address
        reply_to: process.env.REPLY_TO || clubEmail,
        subject: `Ne vedem ${CLUB.meeting.day}! Confirmare vizită ${CLUB.name}`,
        html:    confirmHtml,
      }),
    }).catch(err => console.error('Confirm email error:', err));

    return res.status(200).json({ ok: true });

  } catch (err) {
    console.error('Register handler error:', err);
    return res.status(500).json({ error: 'Server error', detail: err.message });
  }
};
