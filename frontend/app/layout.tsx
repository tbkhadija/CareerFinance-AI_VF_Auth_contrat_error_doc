import './globals.css'
import { Inter } from 'next/font/google'
import { ReactNode } from 'react'
import ClientLayoutWrapper from '../components/ClientLayoutWrapper'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'CareerFinance AI',
  description: 'Votre assistant intelligent pour optimiser votre carrière et comprendre vos finances',
}

interface RootLayoutProps {
  children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="fr">
      <body className={`${inter.className} antialiased`}>
        <ClientLayoutWrapper>
          {children}
        </ClientLayoutWrapper>
      </body>
    </html>
  )
}