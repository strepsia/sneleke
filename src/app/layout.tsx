import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'SNELEKE - Sistema RRHH',
  description: 'Sistema de Gestion de Recursos Humanos',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='es'>
      <body className='bg-zinc-950 text-white antialiased'>{children}</body>
    </html>
  )
}
