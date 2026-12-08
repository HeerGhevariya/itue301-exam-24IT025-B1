import { useCallback, useState } from 'react'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState({
    user: null,
    token: null,
    role: null,
  })

  function login({ user, token, role }) {
    setSession({
      user: user ?? null,
      token,
      role: role ?? user?.role ?? null,
    })
  }

  const logout = useCallback(() => {
    setSession({ user: null, token: null, role: null })
  }, [])

  const value = { ...session, login, logout }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
