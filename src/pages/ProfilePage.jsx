import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, Mail, Moon, Sun } from 'lucide-react'
import ProtectedLayout from '../components/ProtectedLayout'
import { fetchProfile } from '../api'

function ProfilePage({ theme, toggleTheme }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetchProfile()
        setProfile(response.data.user)
      } catch {
        setError('Erro ao carregar perfil.')
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [])

  return (
    <ProtectedLayout theme={theme} toggleTheme={toggleTheme}>
      <section className="rounded-[32px] border border-white/10 bg-slate-900/80 p-6 shadow-glow">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-400">Perfil</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Perfil e configurações</h1>
          </div>
          <div className="rounded-3xl bg-slate-950/70 px-4 py-3 text-sm text-slate-300">Configurações gerais</div>
        </div>

        {loading && <p className="text-slate-400">Carregando perfil...</p>}
        {error && <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-4 text-red-100">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-2">
          {profile && (
            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6">
              <h2 className="text-xl font-semibold text-white">Informações pessoais</h2>
              <dl className="mt-6 space-y-4 text-sm text-slate-300">
                <div>
                  <dt className="text-slate-400">Nome completo</dt>
                  <dd className="mt-2 text-white">{profile.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">E-mail</dt>
                  <dd className="mt-2 text-white">{profile.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">CPF</dt>
                  <dd className="mt-2 text-white">{profile.cpf}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Data de nascimento</dt>
                  <dd className="mt-2 text-white">{profile.birthdate}</dd>
                </div>
              </dl>
            </div>
          )}

            <div className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6">
                <h2 className="text-xl font-semibold text-white">Aparência</h2>
                <p className="mt-3 text-sm text-slate-400">Escolha como o Finet será exibido neste dispositivo.</p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === 'light'}
                  onClick={toggleTheme}
                  className="mt-5 flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-left transition hover:border-finet-500/40"
                >
                  <span className="flex items-center gap-3">
                    {theme === 'light' ? <Sun className="h-5 w-5 text-finet-300" /> : <Moon className="h-5 w-5 text-finet-300" />}
                    <span>
                      <span className="block font-semibold text-white">Tema claro</span>
                      <span className="mt-1 block text-sm text-slate-400">Interface branca com detalhes verdes</span>
                    </span>
                  </span>
                  <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${theme === 'light' ? 'bg-finet-600' : 'bg-slate-600'}`}>
                    <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${theme === 'light' ? 'left-6' : 'left-1'}`} />
                  </span>
                </button>
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6">
                <h2 className="text-xl font-semibold text-white">Segurança da conta</h2>
                <p className="mt-3 text-sm text-slate-400">Esqueceu sua senha? Solicite um código de verificação enviado ao e-mail cadastrado.</p>
                <Link
                  to="/forgot"
                  className="mt-5 inline-flex items-center gap-3 rounded-2xl bg-finet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-finet-500"
                >
                  <KeyRound className="h-5 w-5" />
                  <span>Redefinir senha por e-mail</span>
                  <Mail className="h-4 w-4" />
                </Link>
              </div>
            </div>
        </div>
      </section>
    </ProtectedLayout>
  )
}

export default ProfilePage
