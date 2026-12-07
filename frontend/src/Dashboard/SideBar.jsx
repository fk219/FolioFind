import { useCallback, useContext, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  FaArrowRightFromBracket,
  FaArrowUpRightFromSquare,
  FaBookOpen,
  FaChartPie,
  FaCloudArrowUp,
  FaTableList,
  FaXmark
} from 'react-icons/fa6'
import { AuthContext } from '../contexts/AuthProvider'

const items = [
  { to: '/admin/dashboard', label: 'Overview', icon: FaChartPie, end: true },
  { to: '/admin/dashboard/upload', label: 'Upload book', icon: FaCloudArrowUp },
  { to: '/admin/dashboard/manage', label: 'Manage books', icon: FaTableList }
]

const initials = (name) =>
  (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'FF'

export default function SideBar({ isOpen, setIsOpen }) {
  const { user, logOut } = useContext(AuthContext)
  const navigate = useNavigate()
  const closeRef = useRef(null)

  const close = useCallback(() => {
    setIsOpen(false)
    window.requestAnimationFrame(() => {
      document.querySelector('[aria-controls="shop-navigation"]')?.focus()
    })
  }, [setIsOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    closeRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, close])

  const handleSignOut = () => {
    logOut()
    navigate('/')
  }

  const displayName = user?.fullName || user?.email || 'Administrator'

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#120d09]/60 lg:hidden"
          aria-label="Close admin menu"
          onClick={close}
        />
      )}

      <aside
        id="shop-navigation"
        aria-label="Shop ledger"
        className={`
          folio-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-paper/10
          transition-transform duration-300 ease-out
          lg:static lg:z-auto lg:h-[calc(100dvh-1.5rem)] lg:w-[244px] lg:translate-x-0
          lg:rounded-[28px] lg:border lg:border-paper/10 lg:shadow-[0_30px_80px_-40px_rgba(0,0,0,0.55)]
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          ${isOpen ? '' : 'invisible lg:visible'}
        `}
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between gap-2 border-b border-paper/10 px-4">
          <NavLink
            to="/admin/dashboard"
            className="flex items-center gap-2.5"
            onClick={close}
            aria-label="FolioFind admin"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper text-ink shadow-[0_10px_24px_-14px_rgba(0,0,0,0.8)]">
              <FaBookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[21px] leading-none tracking-[-0.01em] text-paper">
                FolioFind
              </span>
              <span className="mt-1.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-paper/50">
                Shop ledger
              </span>
            </span>
          </NavLink>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="rounded-full p-2 text-paper/55 transition-colors hover:bg-paper/5 hover:text-paper lg:hidden"
            aria-label="Close admin menu"
          >
            <FaXmark className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Admin">
          <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-paper/35">
            Shop
          </p>
          <ul className="space-y-1">
            {items.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={close}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-brass font-semibold text-[#211712] shadow-[0_12px_30px_-20px_rgba(0,0,0,0.8)]'
                        : 'text-paper/60 hover:bg-paper/5 hover:text-paper'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-paper/10 px-3 py-4">
          <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper/10 text-[10px] font-semibold text-paper">
              {initials(displayName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-paper">{displayName}</p>
              <p className="truncate text-[11px] text-paper/55">Shop administration</p>
            </div>
            <span className="shrink-0 rounded-full border border-brass/35 bg-brass/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-brass">
              {user?.role || 'Admin'}
            </span>
          </div>
          <NavLink
            to="/shop"
            onClick={close}
            className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-paper/60 transition-colors hover:bg-paper/5 hover:text-paper"
          >
            View shop
            <FaArrowUpRightFromSquare className="h-3.5 w-3.5" aria-hidden="true" />
          </NavLink>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-paper/60 transition-colors hover:bg-paper/5 hover:text-brass"
          >
            <FaArrowRightFromBracket className="h-4 w-4 shrink-0" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
