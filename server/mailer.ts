import nodemailer, { type Transporter } from 'nodemailer';

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });
  return cachedTransporter;
}

function wrapBrandedEmail(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: Arial, sans-serif; background:#F8F6F2; padding:24px; color:#0B1F3A;">
      <div style="max-width:600px; margin:0 auto; background:#ffffff; border:1px solid #E5E0D6;">
        <div style="background:#0B1F3A; color:#ffffff; padding:22px 28px; border-bottom:3px solid #C9A227;">
          <div style="font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#C9A227;">TRS TEXTILES</div>
          <h1 style="margin:6px 0 0; font-size:22px; font-weight:600;">${escapeHtml(title)}</h1>
        </div>
        <div style="padding:26px 28px; font-size:14px; line-height:1.6;">
          ${bodyHtml}
        </div>
        <div style="background:#F8F6F2; padding:16px 28px; font-size:12px; color:#556070; border-top:1px solid #E5E0D6;">
          TRS TEXTILES · Premium Unstitched Fabrics &amp; Apparel · Pakistan
        </div>
      </div>
    </div>
  `;
}

export async function sendMail(to: string, subject: string, title: string, bodyHtml: string): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.info(`[TRS Mailer] SMTP not configured. Skipped email to ${to} | Subject: ${subject}`);
    return false;
  }
  const from = process.env.SMTP_FROM?.trim() || `TRS TEXTILES <${process.env.SMTP_USER!.trim()}>`;
  try {
    await transporter.sendMail({
      from,
      to,
      subject,
      html: wrapBrandedEmail(title, bodyHtml),
    });
    return true;
  } catch (err) {
    console.error('[TRS Mailer] Failed to send email:', err);
    return false;
  }
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  trackingNumber?: string;
  totalAmount: number;
  paymentMethod: string;
  city: string;
  items: { product_name: string; quantity: number; line_total: number }[];
  bankDetails?: string;
}): Promise<void> {
  const itemRows = params.items
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px 0; border-bottom:1px solid #F1ECE3;">${escapeHtml(i.product_name)} × ${i.quantity}</td>
          <td style="padding:8px 0; border-bottom:1px solid #F1ECE3; text-align:right;">Rs. ${Math.round(i.line_total).toLocaleString('en-PK')}</td>
        </tr>`
    )
    .join('');

  const bankBlock =
    params.paymentMethod === 'bank_transfer' && params.bankDetails
      ? `<div style="margin:16px 0; padding:12px; background:#F8F6F2; border-left:3px solid #C9A227;">
           <strong>Bank Transfer Details:</strong><br/>${escapeHtml(params.bankDetails)}
         </div>`
      : '';

  await sendMail(
    params.to,
    `Order Confirmed — ${params.orderNumber} | TRS TEXTILES`,
    'Thank You For Your Order',
    `
      <p>Dear ${escapeHtml(params.customerName)},</p>
      <p>Your order <strong>${escapeHtml(params.orderNumber)}</strong> has been received and is now being prepared for dispatch to <strong>${escapeHtml(params.city)}</strong>.</p>
      <p><strong>Tracking Reference:</strong> ${escapeHtml(params.trackingNumber || 'N/A')}<br/>
      <strong>Payment Method:</strong> ${escapeHtml(params.paymentMethod.replace(/_/g, ' '))}</p>
      ${bankBlock}
      <table style="width:100%; border-collapse:collapse; margin:16px 0;">
        ${itemRows}
        <tr>
          <td style="padding:12px 0; font-weight:700;">Total Payable</td>
          <td style="padding:12px 0; font-weight:700; text-align:right;">Rs. ${Math.round(params.totalAmount).toLocaleString('en-PK')}</td>
        </tr>
      </table>
      <p>You can track your shipment anytime on our Track Order page using your order number and email/phone.</p>
    `
  );
}

export async function sendAdminNewOrderAlert(params: {
  adminEmail: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  totalAmount: number;
  paymentMethod: string;
}): Promise<void> {
  if (!params.adminEmail) return;
  await sendMail(
    params.adminEmail,
    `New Store Order ${params.orderNumber} — Rs. ${Math.round(params.totalAmount).toLocaleString('en-PK')}`,
    'New Order Received',
    `
      <p>A new order has been placed on TRS TEXTILES.</p>
      <p>
        <strong>Order Number:</strong> ${escapeHtml(params.orderNumber)}<br/>
        <strong>Customer:</strong> ${escapeHtml(params.customerName)} (${escapeHtml(params.customerPhone)})<br/>
        <strong>City:</strong> ${escapeHtml(params.city)}<br/>
        <strong>Payment Method:</strong> ${escapeHtml(params.paymentMethod.replace(/_/g, ' '))}<br/>
        <strong>Total:</strong> Rs. ${Math.round(params.totalAmount).toLocaleString('en-PK')}
      </p>
      <p>Open your Admin Dashboard to confirm, verify payment receipt, and print the packing slip.</p>
    `
  );
}

export async function sendOrderStatusUpdateEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  orderStatus: string;
  trackingNumber?: string;
}): Promise<void> {
  await sendMail(
    params.to,
    `Order ${params.orderNumber} Update: ${params.orderStatus.toUpperCase()} | TRS TEXTILES`,
    'Order Status Updated',
    `
      <p>Dear ${escapeHtml(params.customerName)},</p>
      <p>Your TRS TEXTILES order <strong>${escapeHtml(params.orderNumber)}</strong> status has been updated to <strong style="text-transform:uppercase;">${escapeHtml(params.orderStatus)}</strong>.</p>
      ${params.trackingNumber ? `<p><strong>Tracking Reference:</strong> ${escapeHtml(params.trackingNumber)}</p>` : ''}
      <p>Thank you for shopping with TRS TEXTILES.</p>
    `
  );
}

export async function sendPasswordResetEmail(to: string, code: string): Promise<boolean> {
  return sendMail(
    to,
    'Password Reset Verification Code | TRS TEXTILES',
    'Reset Your Password',
    `
      <p>We received a request to reset your TRS TEXTILES account password.</p>
      <p>Enter the verification code below within <strong>15 minutes</strong>:</p>
      <div style="margin:18px 0; padding:14px 20px; background:#0B1F3A; color:#C9A227; font-family:monospace; font-size:22px; font-weight:700; letter-spacing:4px; text-align:center;">
        ${escapeHtml(code)}
      </div>
      <p>If you did not request a password reset, you can safely ignore this email.</p>
    `
  );
}

export async function sendContactInquiryAlert(params: {
  adminEmail: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<void> {
  if (!params.adminEmail) return;
  await sendMail(
    params.adminEmail,
    `New Customer Inquiry: ${params.subject} | TRS TEXTILES`,
    'New Customer Inquiry',
    `
      <p><strong>From:</strong> ${escapeHtml(params.name)} (${escapeHtml(params.email)}${params.phone ? `, ${escapeHtml(params.phone)}` : ''})</p>
      <p><strong>Subject:</strong> ${escapeHtml(params.subject)}</p>
      <p style="white-space:pre-wrap; background:#F8F6F2; padding:14px; border:1px solid #E5E0D6;">${escapeHtml(params.message)}</p>
    `
  );
}

export async function sendOtpCodeMail(to: string, code: string, options?: { brandName?: string; heading?: string; expiresMinutes?: number }): Promise<boolean> { const codeStr = String(code).trim(); const brandName = options?.brandName ?? "TRS TEXTILES"; const heading = options?.heading ?? "Code Requested"; const expiresMinutes = options?.expiresMinutes ?? 30; const boxes = codeStr.split("").map((d) => `<td style="padding-right:8px;"><div style="width:40px;height:44px;line-height:44px;text-align:center;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;font-size:22px;font-weight:700;color:#0B1F3A;background:#fff;border:1px solid #D5DDE5;border-radius:8px;">${d}</div></td>`).join(""); const html = `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F4F5F7;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #E5E7EB;"><tr><td style="background:#0B1F3A;padding:20px 28px;border-bottom:3px solid #C9A227;"><div style="font-size:11px;letter-spacing:2px;color:#C9A227;font-weight:700;text-transform:uppercase;">${brandName}</div><div style="font-size:20px;font-weight:700;color:#fff;margin-top:4px;">${heading}</div></td></tr><tr><td style="padding:28px;"><p style="margin:0 0 16px;font-size:14px;color:#4B5563;">Use the following 6-digit verification code to sign in to your account:</p><table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 20px;"><tr>${boxes}</tr></table><p style="margin:0 0 6px;font-size:13px;color:#6B7280;">This code expires in <strong>${expiresMinutes} minutes</strong>.</p><p style="margin:0;font-size:12px;color:#9CA3AF;">If you did not request this code, you can safely ignore this email.</p></td></tr></table></body></html>`; const text = [heading, "", `${codeStr} is your ${brandName} verification code.`, `This code expires in ${expiresMinutes} minutes.`, "If you did not request this code, you can safely ignore this email."].join("\n"); const transporter = getTransporter(); if (!transporter) return false; try { const fromAddr = process.env.SMTP_USER || process.env.EMAIL_USER || ""; await transporter.sendMail({ from: fromAddr ? `"TRS Textiles" <${fromAddr}>` : `"TRS Textiles"`, to, subject: `${codeStr} is your code`, text, html }); return true; } catch (e) { console.error("sendOtpCodeMail error:", e); return false; } }