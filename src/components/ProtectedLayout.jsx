import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  Activity,
  Target,
  TrendingUp,
  User,
  Moon,
  Sun,
  LogOut,
  ShieldCheck,
  HeartPulse,
  Sparkles,
  Menu,
  X,
} from 'lucide-react'
import { ThemeContext } from '../theme'

const navItems = [
  { label: 'Dashboard', path: '/', icon: Home },
  { label: 'Planejamento', path: '/planning', icon: Target },
  { label: 'Insights', path: '/insights', icon: Sparkles },
  { label: 'Emocional', path: '/emotional', icon: HeartPulse },
  { label: 'Sobrevivência', path: '/survival', icon: ShieldCheck },
  { label: 'Transações', path: '/transactions', icon: Activity },
  { label: 'Metas', path: '/goals', icon: Target },
  { label: 'Investimentos', path: '/investments', icon: TrendingUp },
  { label: 'Perfil', path: '/profile', icon: User },
]

function ProtectedLayout({ children, theme: themeProp, toggleTheme: toggleThemeProp }) {
  const location = useLocation()
  const navigate = useNavigate()
  const themeSettings = useContext(ThemeContext)
  const theme = themeProp ?? themeSettings.theme
  const toggleTheme = toggleThemeProp ?? themeSettings.toggleTheme
  const [menuOpen, setMenuOpen] = useState(false)
  const user = JSON.parse(localStorage.getItem('finet-user') || '{}')

  function handleLogout() {
    localStorage.removeItem('finet-token')
    localStorage.removeItem('finet-user')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-4 pb-32 lg:px-6">
        <header className="mb-6 flex items-center justify-between gap-4 rounded-[28px] border border-white/10 bg-slate-900/80 p-4 shadow-glow backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/profile"
              aria-label="Perfil e configurações"
              title="Perfil e configurações"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition ${
                location.pathname === '/profile'
                  ? 'border-finet-300/40 bg-finet-600 text-white'
                  : 'border-white/10 bg-slate-950/70 text-finet-100 hover:border-finet-500/40 hover:bg-slate-900'
              }`}
            >
              <User className="h-5 w-5" />
            </Link>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-finet-600/15 text-finet-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.3em] text-finet-300">Finet</p>
              <h2 className="truncate text-sm font-semibold text-white sm:text-base">Olá, {user.name || 'Usuário'}</h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {toggleTheme && (
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Ativar modo ${theme === 'dark' ? 'claro' : 'escuro'}`}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-slate-950/70 text-finet-100 transition hover:border-finet-500/40 hover:bg-slate-900"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-11 items-center gap-2 rounded-2xl border border-white/10 bg-finet-600/10 px-3 text-sm text-finet-100 transition hover:bg-finet-600/15 sm:px-4"
            >
              <span className="hidden sm:inline">Sair</span>
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="space-y-6">{children}</main>
      </div>

      <div
        className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2"
        style={{ '--dock-step': 'clamp(54px, calc((100vw - 6rem) / 10), 68px)' }}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-[-0.5rem] left-1/2 z-0 h-16 w-[96vw] max-w-[780px] -translate-x-1/2 rounded-[28px] border border-white/10 bg-slate-900/85 shadow-2xl backdrop-blur-xl transition duration-300 ease-out ${
            menuOpen ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
          }`}
        />
        <nav
          aria-label="Atalhos da barra de tarefas"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className="hidden sm:block"
        >
          {navItems.map((item, index) => {
            const Icon = item.icon
            const position = index < 4 ? index - 4 : index - 3
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                onClick={() => setMenuOpen(false)}
                style={{
                  '--dock-offset': `calc(var(--dock-step) * ${position})`,
                  transform: menuOpen
                    ? 'translateX(calc(-50% + var(--dock-offset))) scale(1)'
                    : 'translateX(-50%) scale(0.55)',
                  opacity: menuOpen ? 1 : 0,
                  pointerEvents: menuOpen ? 'auto' : 'none',
                  transitionDelay: menuOpen ? `${Math.abs(position) * 25}ms` : '0ms',
                }}
                className={`absolute bottom-2 left-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-2xl border shadow-lg transition duration-300 ease-out ${
                  active
                    ? 'border-finet-300/40 bg-finet-600 text-white shadow-finet-500/30'
                    : 'border-white/10 bg-slate-800/95 text-finet-100 hover:bg-finet-600 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" />
              </Link>
            )
          })}
        </nav>

        <nav
          aria-label="Opções de navegação"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className={`absolute bottom-[calc(100%+0.75rem)] left-1/2 grid w-[calc(100vw-1.5rem)] -translate-x-1/2 grid-cols-3 gap-2 rounded-[28px] border border-white/10 bg-slate-900/95 p-3 shadow-glow backdrop-blur-xl transition duration-300 ease-out sm:hidden ${
            menuOpen ? 'pointer-events-auto translate-y-0 scale-100 opacity-100' : 'pointer-events-none translate-y-3 scale-95 opacity-0'
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`flex min-w-0 items-center gap-2 rounded-2xl px-2 py-3 text-xs transition ${
                  active ? 'bg-finet-700/90 text-white' : 'text-finet-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? 'Fechar opções de navegação' : 'Abrir opções de navegação'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className={`relative z-10 flex h-14 items-center gap-3 rounded-full border px-6 text-white shadow-[0_12px_40px_rgba(124,58,237,0.4)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-finet-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
            menuOpen
              ? 'border-white/15 bg-slate-800 hover:bg-slate-700'
              : 'border-finet-300/30 bg-finet-600 hover:bg-finet-500'
          }`}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          <span className="text-sm font-semibold">{menuOpen ? 'Fechar' : 'Opções'}</span>
        </button>
      </div>
    </div>
  )
}

export default ProtectedLayout
