const { Resend } = require('resend');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Shared non-throwing email dispatcher (Decision D8, Rule R7).
 * Never throws or rejects — failures are logged to console.error.
 */
const dispatchEmail = async ({ to, subject, html, devSummary }) => {
  try {
    if (!to || typeof to !== 'string' || !EMAIL_REGEX.test(to.trim())) {
      console.error(`[EMAIL:ERROR] Invalid recipient address: "${to}"`);
      return;
    }

    const recipient = to.trim();

    if (process.env.EMAIL_ENABLED !== 'true') {
      console.log(`[EMAIL:DEV] To: ${recipient} | Subject: ${subject} | ${devSummary}`);
      return;
    }

    const from = process.env.EMAIL_FROM || 'noreply@nextup.app';

    // Prefer Brevo HTTP API when BREVO_API_KEY is configured (sends to any recipient without custom domain)
    const brevoKey = process.env.BREVO_API_KEY;
    if (brevoKey) {
      const senderEmail = from.includes('<')
        ? from.match(/<([^>]+)>/)?.[1] || from
        : from;
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'NextUp', email: senderEmail },
          to: [{ email: recipient }],
          subject,
          htmlContent: html,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => response.statusText);
        console.error(`[EMAIL:ERROR] Brevo API returned ${response.status}:`, errBody);
      }
      return;
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error('[EMAIL:ERROR] RESEND_API_KEY is not configured');
      return;
    }

    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from,
      to: recipient,
      subject,
      html,
    });

    if (result?.error) {
      console.error('[EMAIL:ERROR] Resend API returned an error:', result.error);
    }
  } catch (err) {
    console.error('[EMAIL:ERROR] Failed to send email:', err?.message || err);
  }
};

/**
 * Send appointment booking confirmation email (M12, Rule R7).
 */
const sendAppointmentConfirmation = async ({
  to,
  name,
  service,
  date,
  startTime,
  staffName,
}) => {
  const safeName = escapeHtml(name || 'Customer');
  const safeService = escapeHtml(service || 'Appointment');
  const safeDate = escapeHtml(date || '');
  const safeTime = escapeHtml(startTime || '');
  const safeStaff = escapeHtml(staffName || 'Assigned Specialist');

  const subject = `NextUp: Appointment Confirmed — ${service || 'Service'} on ${date}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="color: #4f46e5;">Appointment Confirmed</h2>
      <p>Hi ${safeName},</p>
      <p>Your appointment has been booked with NextUp. Here are your details:</p>
      <ul>
        <li><strong>Service:</strong> ${safeService}</li>
        <li><strong>Specialist:</strong> ${safeStaff}</li>
        <li><strong>Date:</strong> ${safeDate}</li>
        <li><strong>Time:</strong> ${safeTime}</li>
      </ul>
      <p>We look forward to seeing you!</p>
    </div>
  `.trim();

  await dispatchEmail({
    to,
    subject,
    html,
    devSummary: `Confirmation for ${service} with ${staffName || 'staff'} on ${date} at ${startTime}`,
  });
};

/**
 * Send appointment cancellation notice email (M12, Rule R7).
 */
const sendCancellationNotice = async ({ to, name, service, date, startTime }) => {
  const safeName = escapeHtml(name || 'Customer');
  const safeService = escapeHtml(service || 'Appointment');
  const safeDate = escapeHtml(date || '');
  const safeTime = escapeHtml(startTime || '');

  const subject = `NextUp: Appointment Cancelled — ${service || 'Service'} on ${date}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="color: #dc2626;">Appointment Cancelled</h2>
      <p>Hi ${safeName},</p>
      <p>Your appointment has been cancelled:</p>
      <ul>
        <li><strong>Service:</strong> ${safeService}</li>
        <li><strong>Date:</strong> ${safeDate}</li>
        <li><strong>Time:</strong> ${safeTime}</li>
      </ul>
      <p>You can book a new time anytime on NextUp.</p>
    </div>
  `.trim();

  await dispatchEmail({
    to,
    subject,
    html,
    devSummary: `Cancellation for ${service} on ${date} at ${startTime}`,
  });
};

/**
 * Send appointment reschedule notice email (M12, Rule R7).
 */
const sendRescheduleNotice = async ({
  to,
  name,
  service,
  newDate,
  newStartTime,
}) => {
  const safeName = escapeHtml(name || 'Customer');
  const safeService = escapeHtml(service || 'Appointment');
  const safeDate = escapeHtml(newDate || '');
  const safeTime = escapeHtml(newStartTime || '');

  const subject = `NextUp: Appointment Rescheduled — ${service || 'Service'} on ${newDate}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="color: #4f46e5;">Appointment Rescheduled</h2>
      <p>Hi ${safeName},</p>
      <p>Your appointment has been rescheduled to a new time:</p>
      <ul>
        <li><strong>Service:</strong> ${safeService}</li>
        <li><strong>New Date:</strong> ${safeDate}</li>
        <li><strong>New Time:</strong> ${safeTime}</li>
      </ul>
      <p>We look forward to seeing you!</p>
    </div>
  `.trim();

  await dispatchEmail({
    to,
    subject,
    html,
    devSummary: `Rescheduled ${service} to ${newDate} at ${newStartTime}`,
  });
};

module.exports = {
  sendAppointmentConfirmation,
  sendCancellationNotice,
  sendRescheduleNotice,
};
