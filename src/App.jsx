import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { isDemo } from './api/index.js'
import Snow from './components/Snow.jsx'
import Home from './pages/Home.jsx'
import CreateGroup from './pages/CreateGroup.jsx'
import GroupEntry from './pages/GroupEntry.jsx'
import Participant from './pages/Participant.jsx'
import Admin from './pages/Admin.jsx'

export default function App() {
  const location = useLocation()
  return (
    <>
      <Snow />
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-2xl flex-col px-4">
        <header className="flex items-center justify-between py-5">
          <Link to="/" className="group flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
            <span className="wiggle inline-block text-2xl">🎁</span>
            <span className="text-gradient">Sorteo Secreto</span>
          </Link>
          {isDemo && (
            <span className="chip bg-amber-100/90 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" title="Los datos solo se guardan en este navegador">
              Modo demo
            </span>
          )}
        </header>
        <main key={location.pathname} className="fade-up flex-1 pb-10">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/nuevo" element={<CreateGroup />} />
            <Route path="/g/:code" element={<GroupEntry />} />
            <Route path="/g/:code/yo" element={<Participant />} />
            <Route path="/g/:code/admin/:token" element={<Admin />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </main>
        <footer className="py-6 text-center text-xs text-stone-400">
          🤫 Nadie, ni siquiera quien organiza, puede ver quién regala a quién.
        </footer>
      </div>
    </>
  )
}
