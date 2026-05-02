"use client"

import { useState, useCallback, useEffect } from "react"
import { DeskLamp } from "@/components/desk-lamp"
import { LoginForm } from "@/components/login-form"

export default function LoginPage() {
  const [isLampOn, setIsLampOn] = useState(false)
  const [hue, setHue] = useState(200)

  const [currentTime, setCurrentTime] = useState<Date | null>(null)

  const handleToggle = useCallback(() => {
    setIsLampOn(prev => !prev)
    // Generate random hue when toggling
    setHue(Math.floor(Math.random() * 360))
  }, [])

  // Initialize and update time on client side only
  useEffect(() => {
    setCurrentTime(new Date())
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formattedDate = currentTime?.toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }) ?? ""

  const formattedTime = currentTime?.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit"
  }) ?? ""

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-500"
      style={{
        backgroundColor: "#121921",
        ["--on" as string]: isLampOn ? 1 : 0,
        ["--shade-hue" as string]: hue
      }}
    >
      {/* Main Content */}
      <main className="min-h-screen flex flex-col lg:flex-row items-center justify-center px-4 py-8 gap-8 lg:gap-16">
        {/* Desk Lamp */}
        <div className="flex-shrink-0">
          <DeskLamp isOn={isLampOn} hue={hue} onToggle={handleToggle} />
        </div>

        {/* Login Form */}
        <div className="flex-shrink-0 w-full max-w-md">
          <LoginForm isVisible={isLampOn} hue={hue} />
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-4 left-0 right-0 text-center text-[#5a6a7a] text-xs pb-2">
        <p>{formattedDate} {formattedTime}</p>
        <p className="mt-1">Designed by liugz_a</p>
      </footer>
    </div>
  )
}
