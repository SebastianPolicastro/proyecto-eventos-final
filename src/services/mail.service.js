import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';

let transporter;

const isConfigured = () =>
  Boolean(env.MAIL_HOST && env.MAIL_PORT && env.MAIL_USER && env.MAIL_PASS && env.MAIL_FROM);

const getTransporter = () => {
  transporter ??= nodemailer.createTransport({
    host: env.MAIL_HOST,
    port: Number(env.MAIL_PORT),
    secure: Number(env.MAIL_PORT) === 465,
    auth: { user: env.MAIL_USER, pass: env.MAIL_PASS },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  return transporter;
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const formatDate = (date) =>
  new Date(date).toLocaleString('es-AR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: TIME_ZONE
  });

export const sendEnrollmentConfirmation = async ({ to, event, ticket }) => {
  if (!isConfigured()) {
    logger.warn('El envío de emails no está configurado: no se envió la confirmación');
    return false;
  }

  const date = formatDate(event.date);
  const lines = [
    '¡Tu inscripción está confirmada!',
    '',
    `Evento: ${event.title}`,
    `Fecha: ${date}`,
    `Lugar: ${event.location}`,
    `Cantidad de entradas: ${ticket.quantity}`,
    `Código de reserva: ${ticket.reservationCode}`
  ];

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to,
    subject: `Inscripción confirmada: ${event.title}`,
    text: lines.join('\n'),
    html: `
      <h2>¡Tu inscripción está confirmada!</h2>
      <p><strong>Evento:</strong> ${escapeHtml(event.title)}</p>
      <p><strong>Fecha:</strong> ${escapeHtml(date)}</p>
      <p><strong>Lugar:</strong> ${escapeHtml(event.location)}</p>
      <p><strong>Cantidad de entradas:</strong> ${ticket.quantity}</p>
      <p><strong>Código de reserva:</strong> ${escapeHtml(ticket.reservationCode)}</p>
    `
  });

  return true;
};
