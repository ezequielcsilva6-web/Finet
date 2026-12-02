import { Router } from 'express'
import { addTransaction, calculateSummary, deleteTransaction, getTransactions, updateTransaction } from '../db.js'

const router = Router()
const recurrences = ['Único', 'Semanal', 'Mensal', 'Anual']

function isValidTransaction(payload) {
  if (!payload || typeof payload !== 'object') return false
  const parsedDate = typeof payload.date === 'string' ? new Date(`${payload.date}T00:00:00.000Z`) : null
  const validDate = typeof payload.date === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(payload.date)
    && parsedDate
    && !Number.isNaN(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === payload.date
  return typeof payload.title === 'string'
    && payload.title.trim().length > 0
    && payload.title.trim().length <= 120
    && typeof payload.category === 'string'
    && payload.category.trim().length > 0
    && payload.category.trim().length <= 60
    && ['income', 'expense'].includes(payload.type)
    && Number.isFinite(Number(payload.amount))
    && Number(payload.amount) > 0
    && validDate
    && (payload.note === undefined || (typeof payload.note === 'string' && payload.note.length <= 500))
    && (payload.recurrence === undefined || recurrences.includes(payload.recurrence))
}

function transactionPayload(payload) {
  return {
    ...payload,
    title: payload.title.trim(),
    category: payload.category.trim(),
    amount: Number(payload.amount),
  }
}

router.get('/summary', (req, res) => {
  const summary = calculateSummary(req.user.id)
  return res.json(summary)
})

router.get('/transactions', (req, res) => {
  const transactions = getTransactions(req.user.id)
  return res.json({ transactions })
})

router.post('/transactions', (req, res) => {
  if (!isValidTransaction(req.body)) {
    return res.status(400).json({ message: 'Informações incompletas da transação.' })
  }
  const id = addTransaction(req.user.id, transactionPayload(req.body))
  return res.status(201).json({ message: 'Transação criada.', id })
})

router.put('/transactions/:id', (req, res) => {
  const transactionId = Number(req.params.id)
  if (!Number.isSafeInteger(transactionId) || transactionId <= 0 || !isValidTransaction(req.body)) {
    return res.status(400).json({ message: 'Dados inválidos para atualizar a transação.' })
  }
  const updated = updateTransaction(req.user.id, transactionId, transactionPayload(req.body))
  if (!updated) return res.status(404).json({ message: 'Transação não encontrada.' })
  return res.json({ message: 'Transação atualizada.' })
})

router.delete('/transactions/:id', (req, res) => {
  const transactionId = Number(req.params.id)
  if (!Number.isSafeInteger(transactionId) || transactionId <= 0) {
    return res.status(400).json({ message: 'Identificador de transação inválido.' })
  }
  const deleted = deleteTransaction(req.user.id, transactionId)
  if (!deleted) return res.status(404).json({ message: 'Transação não encontrada.' })
  return res.json({ message: 'Transação removida.' })
})

export default router
