'use client'

import { ReactNode } from 'react'
import SimpleNavbar from '../components/Layout/SimpleNavbar'
import FloatingChatbot from '../components/Chat/FloatingChatbot'
import { ThemeProvider } from '../contexts/ThemeContext'
import ThemeToggle from '../components/ThemeToggle'
import { AuthProvider } from '../lib/useAuth'

interface ClientLayoutWrapperProps {
  children: ReactNode
}

export default function ClientLayoutWrapper({ children }: ClientLayoutWrapperProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SimpleNavbar />
        {children}
        <FloatingChatbot />
        <ThemeToggle />
      </AuthProvider>
    </ThemeProvider>
  )
}