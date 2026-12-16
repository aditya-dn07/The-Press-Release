import type { MailMessage } from './mail.js';

export function mailContent(message: MailMessage) {
  if (message.purpose === 'contact') return {
    subject: 'The Press Release contact enquiry', replyTo: message.email,
    text: 'From: ' + message.name + '\nEmail: ' + message.email + '\n\n' + message.body,
  };
  if (message.purpose === 'client_notification') return { subject: message.subject, html: message.html };
  const subjects = { verify_email: 'Verify your email', reset_password: 'Reset your password',
    contributor_invite: 'Your Publisher invitation', staff_invite: 'Your staff invitation' };
  return { subject: 'The Press Release: ' + subjects[message.purpose],
    text: subjects[message.purpose] + '\n\n' + message.url + '\n\nIf you did not request this, ignore this email.' };
}
