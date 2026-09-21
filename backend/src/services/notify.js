import nodemailer from "nodemailer";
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

async function smsClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) return null;
  const { default: twilio } = await import("twilio");
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

export async function notifyUser({ user, task, title, body }) {
  const results = [];

  if (user.notifyInApp !== false) {
    const msg = await Message.create({
      user: user._id,
      task: task?._id,
      channel: "inapp",
      title,
      body,
      sent: true,
    });
    results.push({ channel: "inapp", id: msg._id });
  }

  if (user.notifyEmail && user.email) {
    const msg = await Message.create({
      user: user._id,
      task: task?._id,
      channel: "email",
      title,
      body,
    });
    const transport = mailer();
    try {
      if (transport) {
        await transport.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: user.email,
          subject: title,
          text: body,
        });
        msg.sent = true;
      } else {
        msg.error = "SMTP not configured — stored as message only";
      }
    } catch (err) {
      msg.error = err.message;
    }
    await msg.save();
    results.push({ channel: "email", sent: msg.sent, error: msg.error });
  }

  if (user.notifySms && user.phone) {
    const msg = await Message.create({
      user: user._id,
      task: task?._id,
      channel: "sms",
      title,
      body,
    });
    const client = await smsClient();
    try {
      if (client && process.env.TWILIO_FROM) {
        await client.messages.create({
          from: process.env.TWILIO_FROM,
          to: user.phone,
          body: `${title}\n${body}`,
        });
        msg.sent = true;
      } else {
        msg.error = "Twilio not configured — stored as message only";
      }
    } catch (err) {
      msg.error = err.message;
    }
    await msg.save();
    results.push({ channel: "sms", sent: msg.sent, error: msg.error });
  }

  return results;
}
