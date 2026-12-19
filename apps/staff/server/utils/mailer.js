// Gửi email hệ thống từ server (dùng cho tính năng cần gửi mail ngay tại server, vd link đăng ký PRE-MBA).
// Cùng tài khoản gửi / biến môi trường với /api/send-email (system@westernsydney.edu.vn, mật khẩu ứng dụng MAIL_PSW_FALLBACK).
// Khác /api/send-email: lỗi được ném ra (MAIL_NOT_CONFIGURED / MAIL_SEND_FAILED) để nơi gọi biết mà hoàn tác, không trả { success: false }.
import nodemailer from 'nodemailer'

const SYSTEM_SENDER = 'system@westernsydney.edu.vn'

// Escape ký tự đặc biệt khi đưa chuỗi của người dùng vào HTML email
export const escapeHtml = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

export const sendSystemMail = async ({ to, subject, html, alias = 'ISB' }) => {
  const pass = process.env.MAIL_PSW_FALLBACK
  if (!pass) {
    console.error('[Mail] Missing MAIL_PSW_FALLBACK')
    throw createError({ statusCode: 500, statusMessage: 'MAIL_NOT_CONFIGURED' })
  }
  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: SYSTEM_SENDER, pass } })
  try {
    await transporter.sendMail({ from: `${alias} <${SYSTEM_SENDER}>`, to, subject, html })
  } catch (e) {
    console.error('[Mail] send failed:', e?.message || e)
    throw createError({ statusCode: 502, statusMessage: 'MAIL_SEND_FAILED' })
  }
}
