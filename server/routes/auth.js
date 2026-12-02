import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { Router } from 'express'
import { Buffer } from 'node:buffer'
import { createHmac, randomInt } from 'node:crypto'
import process from 'node:process'
import nodemailer from 'nodemailer'
import rateLimit from 'express-rate-limit'
import {
  changePasswordWithResetCode,
  checkPasswordResetCode,
  createUser,
  deletePasswordResetCode,
  getPasswordResetCode,
  getUserByCPF,
  getUserByEmail,
  getUserById,
  savePasswordResetCode,
} from '../db.js'

const router = Router()
const jwtSecret = () => process.env.JWT_SECRET || 'finet-secret'
const resetRequestLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Muitas solicitações. Tente novamente em alguns minutos.' },
})
const resetConfirmLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Tente novamente em alguns minutos.' },
})

function getSmtpConfig() {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const from = process.env.SMTP_FROM
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!host || !from || !Number.isInteger(port) || port < 1 || port > 65535 || Boolean(user) !== Boolean(pass)) return null
  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    requireTLS: process.env.SMTP_SECURE !== 'true',
    ...(user && pass ? { auth: { user, pass } } : {}),
  }
}

function getResetSecret() {
  const resetSecret = process.env.PASSWORD_RESET_SECRET
  const secret = resetSecret && !resetSecret.startsWith('replace-with-') ? resetSecret : process.env.JWT_SECRET
  if (!secret || secret === 'finet-secret' || secret.startsWith('replace-with-') || secret.length < 32) return null
  return secret
}

function hashResetCode(userId, code) {
  return createHmac('sha256', getResetSecret()).update(`${userId}:${code}`).digest('hex')
}

router.post('/register', async (req, res) => {
  const { name, cpf, email, password, birthdate } = req.body || {}
  if (!name || !cpf || typeof email !== 'string' || !email.trim() || !password || !birthdate) {
    return res.status(400).json({ message: 'Todos os campos são obrigatórios.' })
  }

  if (getUserByEmail(email)) {
    return res.status(409).json({ message: 'E-mail já cadastrado.' })
  }
  if (getUserByCPF(cpf)) {
    return res.status(409).json({ message: 'CPF já cadastrado.' })
  }

  const encrypted = await bcrypt.hash(password, 10)
  const userId = createUser({ name, cpf, email: email.trim().toLowerCase(), password: encrypted, birthdate })
  const user = getUserById(userId)
  return res.status(201).json({ message: 'Cadastro realizado com sucesso.', user })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ message: 'E-mail e senha são obrigatórios.' })
  }

  const user = getUserByEmail(email)
  if (!user) {
    return res.status(401).json({ message: 'Credenciais inválidas.' })
  }

  const isValid = await bcrypt.compare(password, user.password)
  if (!isValid) {
    return res.status(401).json({ message: 'Credenciais inválidas.' })
  }

  const token = jwt.sign({ userId: user.id }, jwtSecret(), { expiresIn: '8h' })
  const safeUser = getUserById(user.id)
  return res.json({ token, user: safeUser })
})

router.post('/forgot-password', resetRequestLimit, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'E-mail é obrigatório.' })
  }

  const smtpConfig = getSmtpConfig()
  if (!smtpConfig || !getResetSecret()) {
    return res.status(503).json({ message: 'Recuperação indisponível. Configure SMTP e um segredo com pelo menos 32 caracteres.' })
  }

  const user = getUserByEmail(email)
  if (user) {
    const code = String(randomInt(100000, 1000000))
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    savePasswordResetCode(user.id, hashResetCode(user.id, code), expiresAt)

    try {
      await nodemailer.createTransport(smtpConfig).sendMail({
        from: process.env.SMTP_FROM,
        to: user.email,
        subject: 'Código para redefinir sua senha do Finet',
        text: `Seu código de verificação é ${code}. Ele expira em 10 minutos. Se você não solicitou a redefinição, ignore este e-mail.`,
        html: `<p>Use este código para redefinir sua senha do Finet:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>O código expira em 10 minutos. Se você não solicitou a redefinição, ignore este e-mail.</p>`,
      })
    } catch (error) {
      deletePasswordResetCode(user.id)
      console.error('Falha ao enviar o código de redefinição por e-mail:', error.message)
      return res.status(503).json({ message: 'Não foi possível enviar o código agora. Tente novamente mais tarde.' })
    }
  }

  return res.json({ message: 'Se este e-mail estiver cadastrado, enviaremos um código de verificação.' })
})

router.post('/reset-password', resetConfirmLimit, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const { code, password } = req.body || {}
  if (
    !email
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof code !== 'string'
    || !/^\d{6}$/.test(code)
    || typeof password !== 'string'
    || password.length < 8
    || Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({ message: 'Informe o e-mail, o código de 6 dígitos e uma senha válida (8 a 72 bytes).' })
  }
  if (!getResetSecret()) {
    return res.status(503).json({ message: 'Recuperação indisponível. Configure um segredo com pelo menos 32 caracteres.' })
  }

  const user = getUserByEmail(email)
  const reset = user ? getPasswordResetCode(user.id) : null
  const expiresAt = reset ? Date.parse(reset.expires_at) : NaN
  if (!user || !reset || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || reset.attempts >= 5) {
    if (user) deletePasswordResetCode(user.id)
    return res.status(400).json({ message: 'Código inválido ou expirado. Solicite um novo código.' })
  }

  const codeHash = hashResetCode(user.id, code)
  if (!checkPasswordResetCode(user.id, codeHash)) {
    return res.status(400).json({ message: 'Código inválido ou expirado. Solicite um novo código.' })
  }

  let passwordHash
  try {
    passwordHash = await bcrypt.hash(password, 10)
  } catch (error) {
    console.error('Falha ao gerar a nova senha:', error.message)
    return res.status(500).json({ message: 'Não foi possível redefinir a senha agora.' })
  }

  if (!changePasswordWithResetCode(user.id, codeHash, passwordHash)) {
    return res.status(400).json({ message: 'Código inválido ou expirado. Solicite um novo código.' })
  }

  return res.json({ message: 'Senha redefinida com sucesso. Você já pode entrar com a nova senha.' })
})

router.get('/profile', (req, res) => {
  const authHeader = req.headers.authorization
  if (!authHeader) {
    return res.status(401).json({ message: 'Não autorizado.' })
  }
  const token = authHeader.split(' ')[1]
  try {
    const payload = jwt.verify(token, jwtSecret())
    const user = getUserById(payload.userId)
    return res.json({ user })
  } catch {
    return res.status(401).json({ message: 'Token inválido.' })
  }
})

export default router
