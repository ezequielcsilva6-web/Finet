import fs from 'fs'
import path from 'path'
import { Buffer } from 'node:buffer'
import { timingSafeEqual } from 'crypto'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, 'data')
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

const file = path.join(dataDir, 'finet.json')

function readDb() {
  if (!fs.existsSync(file)) {
    const initial = { users: [], transactions: [], goals: [], investmentProfiles: [], passwordResetCodes: [] }
    fs.writeFileSync(file, JSON.stringify(initial, null, 2))
    return initial
  }
  try {
    const raw = fs.readFileSync(file, 'utf8')
    return JSON.parse(raw || '{}')
  } catch {
    return { users: [], transactions: [], goals: [], investmentProfiles: [] }
  }
}

function writeDb(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

const now = () => new Date().toISOString()

export function createUser({ name, cpf, email, password, birthdate }) {
  const db = readDb()
  const user = {
    id: Date.now(),
    name,
    cpf,
    email,
    password,
    birthdate,
    created_at: now(),
    updated_at: now(),
  }
  db.users.push(user)
  writeDb(db)
  return user.id
}

export function getUserByEmail(email) {
  const db = readDb()
  if (typeof email !== 'string') return undefined
  const normalizedEmail = email.toLowerCase()
  return db.users.find((user) => typeof user.email === 'string' && user.email.toLowerCase() === normalizedEmail)
}

export function getUserByCPF(cpf) {
  const db = readDb()
  return db.users.find((user) => user.cpf === cpf)
}

export function getUserById(id) {
  const db = readDb()
  const user = db.users.find((u) => u.id === id)
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    cpf: user.cpf,
    email: user.email,
    birthdate: user.birthdate,
    created_at: user.created_at,
  }
}

export function savePasswordResetCode(userId, codeHash, expiresAt) {
  const db = readDb()
  if (!Array.isArray(db.passwordResetCodes)) db.passwordResetCodes = []
  db.passwordResetCodes = db.passwordResetCodes.filter((item) => {
    const expires = Date.parse(item.expires_at)
    return item.user_id !== userId && Number.isFinite(expires) && expires > Date.now()
  })
  db.passwordResetCodes.push({
    user_id: userId,
    code_hash: codeHash,
    expires_at: expiresAt,
    attempts: 0,
    created_at: now(),
  })
  writeDb(db)
}

export function getPasswordResetCode(userId) {
  const db = readDb()
  if (!Array.isArray(db.passwordResetCodes)) return null
  return db.passwordResetCodes.find((item) => item.user_id === userId) || null
}

export function checkPasswordResetCode(userId, codeHash) {
  const db = readDb()
  if (!Array.isArray(db.passwordResetCodes)) return false
  const reset = db.passwordResetCodes.find((item) => item.user_id === userId)
  const expiresAt = reset ? Date.parse(reset.expires_at) : NaN
  if (!reset || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || reset.attempts >= 5) return false

  const savedHash = Buffer.from(reset.code_hash, 'hex')
  const candidateHash = Buffer.from(codeHash, 'hex')
  if (savedHash.length !== candidateHash.length || !timingSafeEqual(savedHash, candidateHash)) {
    reset.attempts += 1
    writeDb(db)
    return false
  }
  return true
}

export function changePasswordWithResetCode(userId, codeHash, passwordHash) {
  const db = readDb()
  if (!Array.isArray(db.passwordResetCodes)) return false
  const reset = db.passwordResetCodes.find((item) => item.user_id === userId)
  const user = db.users.find((item) => item.id === userId)
  const expiresAt = reset ? Date.parse(reset.expires_at) : NaN
  if (!reset || !user || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || reset.attempts >= 5) return false

  const savedHash = Buffer.from(reset.code_hash, 'hex')
  const candidateHash = Buffer.from(codeHash, 'hex')
  if (savedHash.length !== candidateHash.length || !timingSafeEqual(savedHash, candidateHash)) return false

  user.password = passwordHash
  user.updated_at = now()
  db.passwordResetCodes = db.passwordResetCodes.filter((item) => item.user_id !== userId)
  writeDb(db)
  return true
}

export function deletePasswordResetCode(userId) {
  const db = readDb()
  if (!Array.isArray(db.passwordResetCodes)) return
  const remaining = db.passwordResetCodes.filter((item) => item.user_id !== userId)
  if (remaining.length === db.passwordResetCodes.length) return
  db.passwordResetCodes = remaining
  writeDb(db)
}

export function addTransaction(userId, transaction) {
  const db = readDb()
  const tx = {
    id: Date.now(),
    user_id: userId,
    type: transaction.type,
    category: transaction.category,
    amount: Number(transaction.amount),
    date: transaction.date,
    title: transaction.title,
    note: transaction.note || '',
    recurrence: transaction.recurrence || 'Único',
    created_at: now(),
  }
  db.transactions.unshift(tx)
  writeDb(db)
  return tx.id
}

export function updateTransaction(userId, transactionId, transaction) {
  const db = readDb()
  const tx = db.transactions.find((item) => item.user_id === userId && item.id === transactionId)
  if (!tx) return false

  tx.type = transaction.type
  tx.category = transaction.category
  tx.amount = Number(transaction.amount)
  tx.date = transaction.date
  tx.title = transaction.title.trim()
  tx.note = transaction.note || ''
  tx.recurrence = transaction.recurrence || 'Único'
  tx.updated_at = now()
  writeDb(db)
  return true
}

export function getTransactions(userId) {
  const db = readDb()
  return db.transactions
    .filter((tx) => tx.user_id === userId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at))
}

export function deleteTransaction(userId, transactionId) {
  const db = readDb()
  const initialLength = db.transactions.length
  db.transactions = db.transactions.filter((tx) => !(tx.user_id === userId && tx.id === transactionId))
  if (db.transactions.length === initialLength) return false
  writeDb(db)
  return true
}

export function getGoals(userId) {
  const db = readDb()
  return db.goals
    .filter((goal) => goal.user_id === userId)
    .map((goal) => {
      const target = Number(goal.target_amount || 0)
      const current = Number(goal.current_amount || 0)
      const months = Number(goal.months || 1)
      const progressPercentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0
      const remaining = Math.max(0, target - current)
      const monthlySavings = months > 0 ? Math.round((remaining / months) * 100) / 100 : remaining
      return {
        ...goal,
        target_amount: target,
        current_amount: current,
        months,
        progressPercentage,
        monthlySavings,
      }
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function createGoal(userId, goal) {
  const db = readDb()
  const item = {
    id: Date.now(),
    user_id: userId,
    title: goal.title,
    target_amount: Number(goal.target_amount),
    current_amount: Number(goal.current_amount),
    months: Number(goal.months),
    priority: goal.priority,
    created_at: now(),
  }
  db.goals.unshift(item)
  writeDb(db)
  return item.id
}

export function deleteGoal(userId, goalId) {
  const db = readDb()
  db.goals = db.goals.filter((goal) => !(goal.user_id === userId && goal.id === goalId))
  writeDb(db)
  return true
}

export function getInvestmentProfile(userId) {
  const db = readDb()
  return db.investmentProfiles.find((profile) => profile.user_id === userId)
}

export function saveInvestmentProfile(userId, profile) {
  const db = readDb()
  const existing = db.investmentProfiles.find((p) => p.user_id === userId)
  if (existing) {
    existing.salary = Number(profile.salary)
    existing.invest_amount = Number(profile.invest_amount)
    existing.risk_profile = profile.risk_profile
    existing.updated_at = now()
  } else {
    db.investmentProfiles.push({
      user_id: userId,
      salary: Number(profile.salary),
      invest_amount: Number(profile.invest_amount),
      risk_profile: profile.risk_profile,
      updated_at: now(),
    })
  }
  writeDb(db)
  return true
}

export function calculateSummary(userId) {
  const transactions = getTransactions(userId)
  const nowDate = new Date()
  const currentMonth = `${nowDate.getUTCFullYear()}-${String(nowDate.getUTCMonth() + 1).padStart(2, '0')}`
  const monthTransactions = transactions.filter((item) => item.date.startsWith(currentMonth))
  const incomes = transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
  const expenses = transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
  const balance = incomes - expenses
  const monthlyIncome = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
  const monthlyExpenses = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
  const daysInMonth = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() + 1, 0)).getUTCDate()
  const remainingDays = daysInMonth - nowDate.getUTCDate() + 1
  const remainingBudget = Math.max(0, monthlyIncome - monthlyExpenses)
  const dailyBudget = remainingBudget / remainingDays
  const weeklyBudget = dailyBudget * Math.min(7, remainingDays)
  const survivalDays = monthlyExpenses > 0 ? Math.max(0, Math.floor((balance / monthlyExpenses) * 30)) : null
  const alert = monthlyExpenses === 0
    ? 'Registre despesas deste mês para receber uma análise mais precisa.'
    : balance < 0 ? 'Seu saldo registrado está negativo.' : 'Resumo calculado com seus lançamentos registrados.'
  const prediction = monthlyExpenses > 0
    ? `Com o saldo registrado e o ritmo de despesas deste mês, a estimativa é de ${survivalDays} dias de cobertura.`
    : 'Registre despesas para estimar por quanto tempo seu saldo pode cobrir seus gastos.'
  const riskLevel = monthlyExpenses === 0 ? 'Neutro' : balance < 0 ? 'Alto' : balance / monthlyExpenses < 0.3 ? 'Médio' : 'Baixo'
  const recommendedSavings = Math.max(0, Math.round((monthlyIncome - monthlyExpenses) * 0.3 * 100) / 100)
  const trendData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() - 5 + index, 1))
    const monthKey = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
    const monthItems = transactions.filter((item) => item.date.startsWith(monthKey))
    const monthIncome = monthItems.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
    const monthExpenses = monthItems.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
    const month = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' }).format(date)
    return { month, income: monthIncome, expenses: monthExpenses, balance: monthIncome - monthExpenses }
  })
  return { balance, monthlyIncome, monthlyExpenses, dailyBudget, weeklyBudget, survivalDays, alert, prediction, riskLevel, recommendedSavings, trendData }
}
