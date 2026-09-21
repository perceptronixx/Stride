import nodemailer from "nodemailer";
import twilio from "twilio";
import { Message } from "../models/Message.js";

function mailer() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

function smsClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) return null;
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

export async function notifyUser(user, { title, body, kind = "system", task = null }) {
  if (user.notifyInApp !== false) {
    await Message.create({ user: user._id, task, title, body, kind });
  }

  const transport = mailer();
  if (user.notifyEmail && transport) {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: user.email,
      subject: title,
      text: body,
    });
  }

  const sms = smsClient();
  if (user.notifySms && user.phone && sms && process.env.TWILIO_FROM) {
    await sms.messages.create({
      from: process.env.TWILIO_FROM,
      to: user.phone,
      body: `${title}\n${body}`.slice(0, 320),
    });
  }
}
