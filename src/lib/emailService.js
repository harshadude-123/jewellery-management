import { emailConfig, isEmailConfigured } from './firebase';

/**
 * Sends an email notification ONLY when an external email delivery service
 * (EmailJS or custom webhook) is configured via environment variables.
 * Never simulates or pretends email delivery succeeded when unconfigured.
 */
export async function sendManagerEmailNotification({ toEmail, managerName, subject, message, orderId }) {
  if (!isEmailConfigured) {
    return {
      sent: false,
      configured: false,
      reason: 'Email delivery service is not configured. In-app notification recorded.',
    };
  }

  try {
    if (emailConfig.webhookUrl) {
      const res = await fetch(emailConfig.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toEmail, managerName, subject, message, orderId }),
      });
      if (!res.ok) throw new Error(`Webhook error: ${res.status}`);
      return { sent: true, configured: true };
    }

    if (emailConfig.serviceId && emailConfig.templateId && emailConfig.publicKey) {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: emailConfig.serviceId,
          template_id: emailConfig.templateId,
          user_id: emailConfig.publicKey,
          template_params: {
            to_email: toEmail,
            manager_name: managerName,
            subject,
            message,
            order_id: orderId || 'N/A',
          },
        }),
      });
      if (!res.ok) throw new Error(`EmailJS error: ${res.status}`);
      return { sent: true, configured: true };
    }

    return { sent: false, configured: false, reason: 'Incomplete email configuration.' };
  } catch (err) {
    return { sent: false, configured: true, reason: err.message };
  }
}
