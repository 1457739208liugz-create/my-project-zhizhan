import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '知栈 - AI个人知识库',
  description: '基于AI的个人知识库管理系统',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN" className="bg-[#121921]">
      <body className="font-sans antialiased bg-[#121921]">
        {children}
      </body>
    </html>
  )
}