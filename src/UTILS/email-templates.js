// src/UTILS/email-templates.js

// ⚙️ ألوان وتفاصيل عامة (تقدر تغيرها)
const BRAND = {
  name: "Saraha App",
  primary: "#4CAF50",
  text: "#111827",
  muted: "#6B7280",
  bg: "#F9FAFB",
  card: "#FFFFFF",
};

export function baseTemplate({ title, bodyHtml, button, footerHtml }) {
  const btn = button
    ? `<a href="${button.href}"
          style="display:inline-block;padding:12px 20px;background:${BRAND.primary};
                 color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">
          ${button.label}
       </a>`
    : "";

  return `
  <!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1"/>
      <title>${escapeHtml(title || BRAND.name)}</title>
      <style>
        body { margin:0; background:${BRAND.bg}; font-family: system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial; color:${BRAND.text}; }
        .container { max-width: 560px; margin: 32px auto; padding: 0 16px; }
        .card { background:${BRAND.card}; border-radius: 12px; box-shadow: 0 2px 10px rgba(0,0,0,.06); overflow:hidden; }
        .header { padding: 20px 24px; border-bottom: 1px solid #EFEFEF; }
        .brand { font-weight:700; font-size: 18px; letter-spacing:.3px; }
        .content { padding: 24px; line-height: 1.6; font-size: 15px; }
        .btn { margin-top: 16px; }
        .muted { color: ${BRAND.muted}; font-size: 13px; }
        .footer { text-align:center; padding: 18px; color:${BRAND.muted}; font-size:12px; }
        a { color: ${BRAND.primary}; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="card">
          <div class="header">
            <div class="brand">${escapeHtml(BRAND.name)}</div>
          </div>
          <div class="content">
            ${title ? `<h2 style="margin:0 0 10px 0;">${escapeHtml(title)}</h2>` : ""}
            ${bodyHtml || ""}
            ${btn ? `<div class="btn">${btn}</div>` : ""}
            ${footerHtml ? `<div style="margin-top:16px;">${footerHtml}</div>` : ""}
          </div>
        </div>
        <div class="footer">
          © ${new Date().getFullYear()} ${escapeHtml(BRAND.name)}. All rights reserved.
        </div>
      </div>
    </body>
  </html>`;
}

export function verifyEmailTemplate({ username, verifyUrl }) {
  const title = "Verify your email";
  const bodyHtml = `
    <p>Hi <strong>${escapeHtml(username || "there")}</strong>,</p>
    <p>Thanks for signing up. Please verify your email to activate your account.</p>
  `;
  const footerHtml = `
    <p class="muted">
      If the button doesn't work, copy and open this link:<br>
      <span style="word-break: break-all;">${escapeHtml(verifyUrl)}</span>
    </p>`;
  const html = baseTemplate({
    title,
    bodyHtml,
    footerHtml,
    button: { href: verifyUrl, label: "Verify Now" },
  });
  const text = [
    `${title}`,
    `Hello ${username || "there"},`,
    `Verify your account: ${verifyUrl}`,
  ].join("\n");
  return { html, text, subject: "Verify your email" };
}

export function resetOtpTemplate({ username, otp }) {
  const title = "Password Reset Code";
  const bodyHtml = `
    <p>Hello <strong>${escapeHtml(username || "there")}</strong>,</p>
    <p>Use the following one-time code to reset your password:</p>
    <div style="font-size:28px;font-weight:700;letter-spacing:6px;margin:12px 0;">${escapeHtml(
      String(otp)
    )}</div>
    <p class="muted">This code expires in 5 minutes.</p>
  `;
  const html = baseTemplate({ title, bodyHtml });
  const text = [
    `${title}`,
    `Code: ${otp}`,
    `Expires in 5 minutes.`,
  ].join("\n");
  return { html, text, subject: "Your reset code" };
}

// بسيط لتأمين النص داخل HTML
function escapeHtml(s = "") {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
