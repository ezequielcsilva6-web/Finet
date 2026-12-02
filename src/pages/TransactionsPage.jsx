import { useEffect, useMemo, useState } from 'react'
import ProtectedLayout from '../components/ProtectedLayout'
import { createTransaction, deleteTransaction, fetchTransactions, updateTransaction } from '../api'

const categories = ['Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Moradia', 'Cartão de crédito', 'Investimentos', 'Educação', 'Delivery', 'Outros']

function currentDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function createEmptyForm() {
  return { title: '', amount: '', type: 'expense', category: 'Alimentação', date: currentDate(), note: '', recurrence: 'Único' }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatDate(value) {
  if (!value) return 'Data não informada'
  return new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T12:00:00`))
}

function TransactionsPage() {
  const [transactions, setTransactions] = useState([])
  const [form, setForm] = useState(createEmptyForm)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [month, setMonth] = useState(() => currentDate().slice(0, 7))
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadTransactions()
  }, [])

  async function loadTransactions() {
    setLoading(true)
    try {
      const response = await fetchTransactions()
      setTransactions(response.data.transactions)
    } catch {
      setError('Não foi possível carregar transações.')
    } finally {
      setLoading(false)
    }
  }

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = { ...form, amount: Number(form.amount) }
      if (editingId === null) {
        await createTransaction(payload)
      } else {
        await updateTransaction(editingId, payload)
      }
      setForm(createEmptyForm())
      setEditingId(null)
      await loadTransactions()
    } catch {
      setError('Não foi possível salvar a transação. Confira os dados e tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(transaction) {
    setEditingId(transaction.id)
    setForm({
      title: transaction.title,
      amount: String(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      date: transaction.date,
      note: transaction.note || '',
      recurrence: transaction.recurrence || 'Único',
    })
    setError('')
  }

  async function handleDelete(id) {
    if (!window.confirm('Tem certeza de que deseja excluir esta transação?')) return
    setError('')
    try {
      await deleteTransaction(id)
      await loadTransactions()
      if (editingId === id) {
        setEditingId(null)
        setForm(createEmptyForm())
      }
    } catch {
      setError('Não foi possível excluir a transação.')
    }
  }

  const availableCategories = useMemo(
    () => [...new Set([...categories, ...transactions.map((transaction) => transaction.category)])].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [transactions],
  )
  const availableMonths = useMemo(
    () => [...new Set([currentDate().slice(0, 7), ...transactions.map((transaction) => transaction.date.slice(0, 7))])].sort().reverse(),
    [transactions],
  )

  const filteredTransactions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('pt-BR')
    return transactions.filter((transaction) => {
      const matchesSearch = !normalizedSearch
        || transaction.title.toLocaleLowerCase('pt-BR').includes(normalizedSearch)
        || transaction.category.toLocaleLowerCase('pt-BR').includes(normalizedSearch)
        || (transaction.note || '').toLocaleLowerCase('pt-BR').includes(normalizedSearch)
      return matchesSearch
        && (!month || transaction.date.startsWith(month))
        && (typeFilter === 'all' || transaction.type === typeFilter)
        && (categoryFilter === 'all' || transaction.category === categoryFilter)
    })
  }, [categoryFilter, month, search, transactions, typeFilter])

  const totals = useMemo(() => filteredTransactions.reduce((result, transaction) => {
    result[transaction.type] += Number(transaction.amount)
    return result
  }, { income: 0, expense: 0 }), [filteredTransactions])

  function exportCsv() {
    const rows = [
      ['Data', 'Descrição', 'Tipo', 'Categoria', 'Valor (BRL)', 'Recorrência', 'Observação'],
      ...filteredTransactions.map((transaction) => [
        transaction.date,
        transaction.title,
        transaction.type === 'income' ? 'Receita' : 'Despesa',
        transaction.category,
        Number(transaction.amount).toFixed(2),
        transaction.recurrence || 'Único',
        transaction.note || '',
      ]),
    ]
    const csv = `\uFEFF${rows.map((row) => row.map((value) => {
      const cell = String(value)
      const safeCell = /^[\s]*[=+\-@]/.test(cell) ? `'${cell}` : cell
      return `"${safeCell.replaceAll('"', '""')}"`
    }).join(';')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `finet-transacoes-${currentDate()}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <ProtectedLayout>
      <section className="rounded-[32px] border border-white/10 bg-slate-900/80 p-6 shadow-glow">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-400">Controle financeiro</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Movimentações</h1>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredTransactions.length === 0}
            className="rounded-3xl border border-white/10 px-4 py-3 text-sm text-finet-100 transition hover:border-finet-500/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Exportar CSV ({filteredTransactions.length})
          </button>
        </div>

        <div className="mb-6 grid gap-4 rounded-3xl border border-white/10 bg-slate-950/60 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm text-slate-300">
            Buscar
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-finet-500"
              placeholder="Descrição, categoria ou nota"
            />
          </label>
          <label className="text-sm text-slate-300">
            Mês
            <select
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500"
            >
              <option value="">Todos os meses</option>
              {availableMonths.map((monthValue) => (
                <option key={monthValue} value={monthValue}>
                  {new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${monthValue}-01T00:00:00Z`))}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300">
            Tipo
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500"
            >
              <option value="all">Todos</option>
              <option value="income">Receitas</option>
              <option value="expense">Despesas</option>
            </select>
          </label>
          <label className="text-sm text-slate-300">
            Categoria
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500"
            >
              <option value="all">Todas</option>
              {availableCategories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
        </div>

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-4">
            <p className="text-sm text-slate-400">Lançamentos exibidos</p>
            <p className="mt-2 text-2xl font-semibold text-white">{filteredTransactions.length}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-4">
            <p className="text-sm text-slate-400">Receitas exibidas</p>
            <p className="mt-2 text-2xl font-semibold text-emerald-300">{formatCurrency(totals.income)}</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-4">
            <p className="text-sm text-slate-400">Despesas exibidas</p>
            <p className="mt-2 text-2xl font-semibold text-rose-300">{formatCurrency(totals.expense)}</p>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6">
            <h2 className="text-xl font-semibold text-white">Histórico</h2>
            <div className="mt-6 space-y-4">
              {loading ? (
                <p className="text-slate-400">Carregando transações...</p>
              ) : filteredTransactions.length === 0 ? (
                <p className="text-slate-400">Nenhuma transação encontrada para esses filtros.</p>
              ) : (
                filteredTransactions.map((transaction) => (
                  <div key={transaction.id} className="flex flex-col gap-4 rounded-3xl border border-white/5 bg-slate-900/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm text-slate-400">{transaction.category}</p>
                      <h3 className="mt-2 text-lg font-semibold text-white">{transaction.title}</h3>
                      <p className="mt-2 text-sm text-slate-500">{formatDate(transaction.date)} • {transaction.recurrence}</p>
                      {transaction.note && <p className="mt-2 break-words text-sm text-slate-400">{transaction.note}</p>}
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <p className={`text-xl font-semibold ${transaction.type === 'income' ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                      </p>
                      <div className="flex gap-4 text-sm">
                        <button type="button" onClick={() => handleEdit(transaction)} className="text-finet-200 hover:text-white">
                          Editar
                        </button>
                        <button type="button" onClick={() => handleDelete(transaction.id)} className="text-slate-400 hover:text-rose-200">
                          Excluir
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6">
            <h2 className="text-xl font-semibold text-white">{editingId === null ? 'Nova transação' : 'Editar transação'}</h2>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <label className="block text-sm text-slate-300">
                Descrição
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={120}
                  required
                  className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  placeholder="Salário, mercado, academia"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm text-slate-300">
                  Valor
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    name="amount"
                    value={form.amount}
                    onChange={handleChange}
                    required
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                    placeholder="R$ 0,00"
                  />
                </label>
                <label className="block text-sm text-slate-300">
                  Categoria
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  >
                    {availableCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm text-slate-300">
                  Tipo
                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  >
                    <option value="expense">Despesa</option>
                    <option value="income">Receita</option>
                  </select>
                </label>
                <label className="block text-sm text-slate-300">
                  Data
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleChange}
                    required
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm text-slate-300">
                  Recorrência
                  <select
                    name="recurrence"
                    value={form.recurrence}
                    onChange={handleChange}
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  >
                    {['Único', 'Semanal', 'Mensal', 'Anual'].map((recurrence) => <option key={recurrence}>{recurrence}</option>)}
                  </select>
                  <span className="mt-2 block text-xs text-slate-500">A recorrência é informativa; não cria lançamentos futuros automaticamente.</span>
                </label>
                <label className="block text-sm text-slate-300">
                  Observação
                  <input
                    type="text"
                    name="note"
                    value={form.note}
                    onChange={handleChange}
                    maxLength={500}
                    className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                    placeholder="Detalhes opcionais"
                  />
                </label>
              </div>

              <button type="submit" disabled={saving} className="w-full rounded-3xl bg-finet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-finet-400 disabled:cursor-wait disabled:opacity-60">
                {saving ? 'Salvando...' : editingId === null ? 'Adicionar movimentação' : 'Salvar alterações'}
              </button>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setForm(createEmptyForm()); setError('') }}
                  className="w-full rounded-3xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5"
                >
                  Cancelar edição
                </button>
              )}
            </form>
          </div>
        </div>

        {error && <div role="alert" className="mt-6 rounded-3xl border border-red-500/20 bg-red-500/10 p-4 text-red-100">{error}</div>}
      </section>
    </ProtectedLayout>
  )
}

export default TransactionsPage
