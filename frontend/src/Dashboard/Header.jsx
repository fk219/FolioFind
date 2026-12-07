import { useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FaArrowUpRightFromSquare, FaBars } from 'react-icons/fa6'
import { AuthContext } from '../contexts/AuthProvider'

const TITLES = [
  ['/admin/dashboard/upload', 'Upload book'],
  ['/admin/dashboard/manage', 'Manage books'],
  ['/admin/dashboard', 'Overview']
]

const initials = (name) =>
  (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'FF'

export default function Header({ onMenu, sidebarOpen }) {
  const { user } = useContext(AuthContext)
  const { pathname } = useLocation()
  const title = TITLES.find(([path]) => pathname.startsWith(path))?.[1] || 'Overview'
  const displayName = user?.fullName || user?.email || 'Administrator'

  return (
    <header className="folio-topbar sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] px-4 lg:px-7">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onMenu}
          aria-label={sidebarOpen ? 'Close admin menu' : 'Open admin menu'}
          aria-expanded={sidebarOpen}
          aria-controls="shop-navigation"
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--muted)] transition-colors hover:bg-[var(--parchment)] hover:text-[var(--ink)] lg:hidden"
        >
          <FaBars className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-base">
          {title}
        </p>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <Link
          to="/shop"
          className="hidden items-center gap-2 rounded-xl px-3 py-2 text-[12px] text-[var(--muted)] transition-colors hover:bg-[var(--parchment)] hover:text-[var(--ink)] sm:inline-flex"
        >
          View shop
          <FaArrowUpRightFromSquare className="h-3 w-3" aria-hidden="true" />
        </Link>

        <div className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--parchment)] p-1 pr-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brass text-[10px] font-semibold text-[#211712]">
            {initials(displayName)}
          </span>
          <span className="hidden max-w-[12rem] truncate text-[13px] font-medium text-[var(--ink)] sm:inline">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  )
}
