import { useCallback, useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaArrowRight, FaCloudArrowUp, FaLayerGroup } from 'react-icons/fa6'
import { AuthContext } from '../contexts/AuthProvider'
import { getBookStats, listBooks } from '../api/books'
import BookCover from '../components/BookCover'

const partOfDay = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'morning'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

const TONES = ['tone-brass', 'tone-olive', 'tone-oxblood']

export default function Dashboard() {
  const { user, token } = useContext(AuthContext)
  const [stats, setStats] = useState(null)
  const [recentBooks, setRecentBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [statsResult, booksResult] = await Promise.all([
        getBookStats({ token }),
        listBooks({ limit: 5 })
      ])
      setStats(statsResult)
      setRecentBooks(booksResult.books || [])
    } catch {
      setError('The ledger could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const displayName = user?.fullName?.trim() || user?.email || 'Administrator'
  const categoryCounts = stats?.categoryCounts || {}
  const totalBooks = stats?.totalBooks || 0
  const maxCategory = Math.max(1, ...Object.values(categoryCounts))
  const categoryEntries = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])
  const topCategories = categoryEntries.slice(0, 3)

  if (loading) {
    return (
      <div className="folio-page">
        <div className="h-9 w-64 animate-pulse rounded-xl bg-parchment motion-reduce:animate-none" />
        <div className="mt-3 h-4 w-80 max-w-full animate-pulse rounded-md bg-parchment motion-reduce:animate-none" />
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-[68px] animate-pulse rounded-2xl border border-line bg-parchment/70 motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-[92px] animate-pulse rounded-2xl border border-line bg-parchment/70 motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="mt-6 h-72 animate-pulse rounded-2xl border border-line bg-parchment/70 motion-reduce:animate-none" />
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          Opening the shop ledger…
        </p>
      </div>
    )
  }

  const context = `${totalBooks} ${totalBooks === 1 ? 'title' : 'titles'} across ${
    stats?.totalCategories || 0
  } ${stats?.totalCategories === 1 ? 'category' : 'categories'}. Signed in as ${displayName}.`

  return (
    <div className="folio-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-[32px] leading-[1.02] tracking-[-0.01em] text-balance text-ink sm:text-[38px]">
            Good {partOfDay()}.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">{context}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/dashboard/upload" className="btn-primary">
            <FaCloudArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            Upload a book
          </Link>
          <Link to="/admin/dashboard/manage" className="btn-outline">
            Manage books
          </Link>
        </div>
      </header>

      {error ? (
        <div className="folio-panel mt-6 p-6">
          <p className="font-display text-2xl text-ink">The ledger is unavailable.</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{error}</p>
          <button type="button" onClick={() => void load()} className="btn-outline mt-5">
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            {topCategories.map(([category, count], index) => (
              <Link to="/admin/dashboard/manage" key={category} className="attention-tile">
                <span className={`attention-tile__icon ${TONES[index % TONES.length]}`}>
                  <FaLayerGroup className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                      {count}
                    </span>
                    <span className="truncate text-[13px] text-[var(--ink)]">{category}</span>
                  </span>
                  <span className="mt-1.5 block truncate text-[11.5px] text-muted">
                    copies in the catalogue
                  </span>
                </span>
                <FaArrowRight className="attention-tile__chevron h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ))}

            <Link to="/admin/dashboard/manage" className="attention-tile">
              <span className="attention-tile__icon tone-parchment">
                <FaCloudArrowUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                    {recentBooks.length}
                  </span>
                  <span className="truncate text-[13px] text-[var(--ink)]">new copies</span>
                </span>
                <span className="mt-1.5 block truncate text-[11.5px] text-muted">
                  latest on the shelves
                </span>
              </span>
              <FaArrowRight className="attention-tile__chevron h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-3" aria-label="Catalogue totals">
            <div className="folio-figure">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                Titles
              </dt>
              <dd className="mt-2 text-[28px] leading-none tracking-[-0.02em] tabular-nums text-ink">
                {totalBooks}
              </dd>
              <span className="mt-2 block text-[11.5px] text-muted">in the catalogue</span>
            </div>
            <div className="folio-figure">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                Categories
              </dt>
              <dd className="mt-2 text-[28px] leading-none tracking-[-0.02em] tabular-nums text-ink">
                {stats?.totalCategories || 0}
              </dd>
              <span className="mt-2 block text-[11.5px] text-muted">in current use</span>
            </div>
            <div className="folio-figure col-span-2 xl:col-span-1">
              <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                Access
              </dt>
              <dd className="mt-2 text-[28px] capitalize leading-none tracking-[-0.02em] text-ink">
                {user?.role || 'admin'}
              </dd>
              <span className="mt-2 block text-[11.5px] text-muted">shop ledger scope</span>
            </div>
          </dl>

          <div className="mt-6 grid gap-4 xl:grid-cols-12">
            <section className="folio-panel xl:col-span-7" aria-labelledby="category-title">
              <div className="folio-panel__head">
                <h2 id="category-title" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  By category
                </h2>
                <span className="text-[11.5px] text-muted">Copies</span>
              </div>
              {categoryEntries.length === 0 ? (
                <div className="px-5 py-12">
                  <p className="font-display text-2xl text-ink">No categories yet.</p>
                  <p className="mt-2 text-sm text-muted">Upload a book to start the catalogue.</p>
                </div>
              ) : (
                <div className="px-5 py-2">
                  {categoryEntries.map(([category, count]) => (
                    <div key={category} className="flex items-center gap-4 border-b border-line py-3.5 last:border-b-0">
                      <span className="w-28 shrink-0 truncate text-sm text-ink">{category}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-parchment">
                        <div
                          className="h-full rounded-full bg-oxblood"
                          style={{ width: `${(count / maxCategory) * 100}%` }}
                        />
                      </div>
                      <span className="w-6 text-right font-mono text-xs tabular-nums text-muted">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="folio-panel xl:col-span-5" aria-labelledby="recent-books-title">
              <div className="folio-panel__head">
                <h2 id="recent-books-title" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                  Recent additions
                </h2>
                <Link to="/admin/dashboard/manage" className="folio-panel__link">
                  View all
                  <FaArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              {recentBooks.length === 0 ? (
                <div className="px-5 py-12">
                  <p className="font-display text-2xl text-ink">No books uploaded yet.</p>
                  <p className="mt-2 text-sm text-muted">New copies appear here as they are listed.</p>
                </div>
              ) : (
                <div className="px-5">
                  {recentBooks.map((book) => (
                    <article key={book._id} className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
                      <div className="h-16 w-11 shrink-0 rounded-md bg-[#EFE6D2] p-1">
                        <BookCover title={book.bookTitle} author={book.authorName} src={book.imageURL} compact />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-lg leading-tight text-ink">{book.bookTitle}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">{book.authorName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                          {book.category}
                        </p>
                        <p className="mt-1 font-mono text-xs tabular-nums text-ink">${Number(book.price || 0).toFixed(2)}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
