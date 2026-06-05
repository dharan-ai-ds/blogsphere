import React from "react"
import { Link } from "react-router-dom"
import { Home, PenSquare, User, LogIn, LogOut } from "lucide-react"
import { NavBar } from "./ui/TubelightNavbar"
import { useAuth } from "../context/AuthContext"

export default function Navbar() {
  const { user, logout } = useAuth()

  const guestItems = [
    { name: "Home", url: "/", icon: Home },
    { name: "Login", url: "/login", icon: LogIn },
  ]

  const userItems = [
    { name: "Home", url: "/", icon: Home },
    { name: "Write", url: "/create", icon: PenSquare },
    { name: "Profile", url: `/profile/${user?.username}`, icon: User },
  ]

  const items = user ? userItems : guestItems

  return (
    <header className="relative w-full h-16">
      {/* Logo on the left */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 z-50 mt-3">
        <Link to="/" className="text-xl font-bold text-white tracking-tight">
          Blog<span className="text-blue-400">Sphere</span>
        </Link>
      </div>

      {/* Logout button on the right */}
      {user && (
        <div className="absolute right-6 top-1/2 -translate-y-1/2 z-50 mt-3">
          <button
            onClick={logout}
            className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-semibold transition-colors"
          >
            <LogOut size={16} />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      )}

      {/* Tubelight nav centered */}
      <NavBar items={items} />
    </header>
  )
}
