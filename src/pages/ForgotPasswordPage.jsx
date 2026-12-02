import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, MailCheck } from 'lucide-react'
import { passwordResetRequest, resetPasswordRequest } from '../api'

function ForgotPasswordPage() {
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSendCode(event) {
    event?.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')
    try {
      await passwordResetRequest({ email: email.trim() })
      setStep('code')
      setCode('')
      setMessage('Se este e-mail estiver cadastrado, enviaremos um código válido por 10 minutos.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Não foi possível enviar o código. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.')
      return
    }

    setLoading(true)
    try {
      const response = await resetPasswordRequest({ email: email.trim(), code, password })
      setStep('complete')
      setPassword('')
      setConfirmPassword('')
      setMessage(response.data.message)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Não foi possível redefinir a senha.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page min-h-screen bg-[radial-gradient(circle_at_top,_rgba(124,58,237,0.18),_transparent_32%),linear-gradient(180deg,_#050816_0%,_#0c1223_100%)] text-white">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-2xl rounded-[32px] border border-white/10 bg-slate-950/90 p-8 shadow-glow backdrop-blur-xl sm:p-10">
          <div className="mb-8 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-finet-300">Finet</p>
            <h1 className="mt-4 text-3xl font-semibold text-white sm:text-4xl">Redefinir senha</h1>
            <p className="mt-3 text-slate-400">
              {step === 'email'
                ? 'Vamos enviar um código de verificação para o e-mail da sua conta.'
                : step === 'code'
                  ? 'Informe o código recebido e escolha uma nova senha.'
                  : 'Sua senha foi atualizada com segurança.'}
            </p>
          </div>

          {message && <div role="status" aria-live="polite" className="mb-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">{message}</div>}
          {error && <div role="alert" className="mb-6 rounded-3xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-100">{error}</div>}

          {step === 'email' && (
            <form className="space-y-5" onSubmit={handleSendCode}>
              <label className="block text-sm font-medium text-slate-300">
                E-mail cadastrado
                <input
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  placeholder="seu@email.com"
                />
              </label>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-3xl bg-finet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-finet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <MailCheck className="h-5 w-5" />
                {loading ? 'Enviando código...' : 'Enviar código de verificação'}
              </button>
            </form>
          )}

          {step === 'code' && (
            <form className="space-y-5" onSubmit={handleResetPassword}>
              <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300">
                Código solicitado para <strong className="text-white">{email}</strong>
                <button
                  type="button"
                  onClick={() => { setStep('email'); setError(''); setMessage('') }}
                  className="ml-2 font-semibold text-finet-300 hover:text-white"
                >
                  Trocar e-mail
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-300">
                Código de verificação
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-center text-2xl tracking-[0.5em] text-white outline-none transition focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  placeholder="000000"
                />
              </label>
              <label className="block text-sm font-medium text-slate-300">
                Nova senha
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  placeholder="Mínimo de 8 caracteres"
                />
              </label>
              <label className="block text-sm font-medium text-slate-300">
                Confirmar nova senha
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="mt-3 w-full rounded-3xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white outline-none transition focus:border-finet-500 focus:ring-2 focus:ring-finet-500/20"
                  placeholder="Digite novamente a senha"
                />
              </label>
              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-3xl bg-finet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-finet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <KeyRound className="h-5 w-5" />
                {loading ? 'Atualizando senha...' : 'Redefinir senha'}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleSendCode}
                className="w-full rounded-3xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-finet-500/40 hover:text-white disabled:opacity-60"
              >
                Reenviar código
              </button>
            </form>
          )}

          {step === 'complete' && (
            <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 text-center">
              <KeyRound className="mx-auto h-8 w-8 text-finet-300" />
              <Link to="/login" className="mt-5 inline-flex rounded-3xl bg-finet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-finet-500">
                Ir para o login
              </Link>
            </div>
          )}

          <div className="mt-8 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
            <Link to="/login" className="font-semibold text-finet-300 hover:text-white">
              Voltar ao login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
