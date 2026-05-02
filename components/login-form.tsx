"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface LoginFormProps {
  isVisible: boolean
  hue: number
}

export function LoginForm({ isVisible, hue }: LoginFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [focusedField, setFocusedField] = useState<string | null>(null)

  const accentColor = `hsl(${hue}, 70%, 60%)`
  const glowColor = `hsl(${hue}, 80%, 50%)`

  const handleLogin = () => {
    router.push("/main")
  }

  return (
    <div
      className="w-full max-w-md transition-all duration-700"
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "scale(1)" : "scale(0.8)",
        transitionTimingFunction: isVisible 
          ? "cubic-bezier(0.34, 1.56, 0.64, 1)" 
          : "cubic-bezier(0.4, 0, 0.2, 1)",
        pointerEvents: isVisible ? "auto" : "none"
      }}
    >
      <div
        className="rounded-2xl p-8 backdrop-blur-sm transition-all duration-500"
        style={{
          backgroundColor: "rgba(26, 35, 48, 0.9)",
          border: `2px solid ${accentColor}`,
          boxShadow: isVisible 
            ? `0 0 40px ${glowColor}40, 0 0 80px ${glowColor}20, inset 0 0 20px ${glowColor}10`
            : "none"
        }}
      >
        <h2
          className="text-3xl font-bold text-center mb-8 transition-colors duration-500"
          style={{ color: accentColor }}
        >
          欢迎回来
        </h2>

        <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
          {/* Email Input */}
          <div className="space-y-2">
            <label className="block text-sm text-[#8a9aaa]">账号</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(null)}
              className="w-full px-4 py-3 rounded-lg bg-[#121921] text-white placeholder-[#5a6a7a] outline-none transition-all duration-300"
              style={{
                border: `2px solid ${focusedField === "email" ? accentColor : "#2a3441"}`,
                boxShadow: focusedField === "email" 
                  ? `0 0 20px ${glowColor}40, 0 0 40px ${glowColor}20`
                  : "none"
              }}
              placeholder="请输入账号"
            />
          </div>

          {/* Password Input */}
          <div className="space-y-2">
            <label className="block text-sm text-[#8a9aaa]">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(null)}
              className="w-full px-4 py-3 rounded-lg bg-[#121921] text-white placeholder-[#5a6a7a] outline-none transition-all duration-300"
              style={{
                border: `2px solid ${focusedField === "password" ? accentColor : "#2a3441"}`,
                boxShadow: focusedField === "password" 
                  ? `0 0 20px ${glowColor}40, 0 0 40px ${glowColor}20`
                  : "none"
              }}
              placeholder="请输入密码"
            />
          </div>

          {/* Login Button */}
          <button
            type="button"
            onClick={handleLogin}
            className="w-full py-3 rounded-lg font-semibold text-white transition-all duration-300 hover:opacity-90 active:scale-[0.98]"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 4px 20px ${glowColor}40`
            }}
          >
            登录
          </button>

          {/* Forgot Password Link */}
          <div className="text-center">
            <a
              href="#"
              className="text-sm transition-colors duration-300 hover:underline"
              style={{ color: accentColor }}
            >
              忘记密码？
            </a>
          </div>
        </form>
      </div>
    </div>
  )
}
