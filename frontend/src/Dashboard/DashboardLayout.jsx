import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import SideBar from './SideBar'
import Header from './Header'

export const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="admin-shell flex h-screen overflow-hidden lg:gap-3 lg:p-3">
      <SideBar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="admin-workspace flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onMenu={() => setSidebarOpen(true)} sidebarOpen={sidebarOpen} />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
