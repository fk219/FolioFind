const {
  mailMode,
  resendApiKey,
  emailFrom,
  frontendUrl,
  verifyTokenTtlMinutes,
  resetTokenTtlMinutes
} = require("../config");

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const logMessage = (to, subject, text) => {
  process.stdout.write(`[mail:log] to=${to} subject="${subject}"\n${text}\n`);
};

async function send({ to, subject, text, html }) {
  if (mailMode !== "resend" || !resendApiKey) {
    logMessage(to, subject, text);
    return { delivered: false, mode: "log" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: emailFrom,
      to: [to],
      subject,
      text,
      ...(html ? { html } : {})
    })
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend failed (${response.status}): ${detail.slice(0, 200)}`);
  }

  return { delivered: true, mode: "resend" };
}

const shell = (title, body) => `<!doctype html>
<html>
  <body style="margin:0;background:#f4f0e8;color:#20120f;font-family:Georgia,serif">
    <div style="max-width:560px;margin:0 auto;padding:36px 24px">
      <p style="font:11px/1.4 ui-monospace,monospace;letter-spacing:.16em;text-transform:uppercase;color:#8a4b12">FolioFind / the second shelf</p>
      <h1 style="font-size:34px;font-weight:400;line-height:1.05;margin:18px 0">${title}</h1>
      <div style="font:15px/1.7 Georgia,serif;color:#3b2a24">${body}</div>
      <p style="margin-top:32px;font:10px/1.5 ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#8a7a72">If you did not request this, you can ignore the message.</p>
    </div>
  </body>
</html>`;

async function sendVerificationEmail({ to, fullName, token }) {
  const link = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;
  const greeting = escapeHtml(fullName || "reader");

  return send({
    to,
    subject: "Verify your FolioFind email",
    text: `Hello ${fullName || "reader"},\n\nVerify your email to finish opening your reading room:\n${link}\n\nThe link expires in ${verifyTokenTtlMinutes} minutes.`,
    html: shell(
      "Confirm the shelf.",
      `<p>Hello ${greeting},</p>
       <p>Verify your email to finish opening your reading room.</p>
       <p><a href="${link}" style="display:inline-block;background:#5b2733;color:#f4f0e8;padding:12px 20px;text-decoration:none">Verify email</a></p>
       <p style="word-break:break-all;font-size:12px;color:#8a7a72">${escapeHtml(link)}</p>`
    )
  });
}

async function sendPasswordResetEmail({ to, fullName, token }) {
  const link = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  const greeting = escapeHtml(fullName || "reader");

  return send({
    to,
    subject: "Reset your FolioFind password",
    text: `Hello ${fullName || "reader"},\n\nChoose a new password here:\n${link}\n\nThe link expires in ${resetTokenTtlMinutes} minutes.`,
    html: shell(
      "A new key for the room.",
      `<p>Hello ${greeting},</p>
       <p>Choose a new password for your FolioFind account.</p>
       <p><a href="${link}" style="display:inline-block;background:#5b2733;color:#f4f0e8;padding:12px 20px;text-decoration:none">Reset password</a></p>
       <p style="word-break:break-all;font-size:12px;color:#8a7a72">${escapeHtml(link)}</p>`
    )
  });
}

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
