"use client"

import { useEffect, useRef, useCallback } from "react"
import gsap from "gsap"
import { Draggable } from "gsap/Draggable"

interface DeskLampProps {
  isOn: boolean
  hue: number
  onToggle: () => void
}

export function DeskLamp({ isOn, hue, onToggle }: DeskLampProps) {
  const pullCordRef = useRef<SVGPathElement>(null)
  const pullHandleRef = useRef<SVGCircleElement>(null)
  const draggableRef = useRef<Draggable[]>()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const startYRef = useRef(0)

  const playClickSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {})
    }
  }, [])

  const animateCord = useCallback((toY: number) => {
    if (!pullCordRef.current) return
    
    const basePath = "M 150 180 Q 150 200 150 220"
    const stretchedPath = `M 150 180 Q 150 ${200 + toY * 0.3} 150 ${220 + toY}`
    
    gsap.to(pullCordRef.current, {
      attr: { d: stretchedPath },
      duration: 0.1,
      ease: "none"
    })
    
    return basePath
  }, [])

  const snapBackCord = useCallback(() => {
    if (!pullCordRef.current) return
    
    const basePath = "M 150 180 Q 150 200 150 220"
    
    gsap.to(pullCordRef.current, {
      attr: { d: basePath },
      duration: 0.6,
      ease: "elastic.out(1, 0.3)"
    })
  }, [])

  useEffect(() => {
    gsap.registerPlugin(Draggable)

    if (!pullHandleRef.current) return

    draggableRef.current = Draggable.create(pullHandleRef.current, {
      type: "y",
      bounds: { minY: 0, maxY: 80 },
      onPress: function() {
        startYRef.current = this.y
      },
      onDrag: function() {
        const deltaY = this.y - startYRef.current
        animateCord(deltaY)
      },
      onRelease: function() {
        const deltaY = this.y - startYRef.current
        
        if (deltaY > 50) {
          playClickSound()
          onToggle()
        }
        
        gsap.to(this.target, {
          y: 0,
          duration: 0.6,
          ease: "elastic.out(1, 0.3)"
        })
        
        snapBackCord()
        startYRef.current = 0
      }
    })

    return () => {
      draggableRef.current?.forEach(d => d.kill())
    }
  }, [onToggle, animateCord, snapBackCord, playClickSound])

  const lightColor = `hsl(${hue}, 70%, 60%)`
  const glowColor = `hsl(${hue}, 80%, 50%)`

  return (
    <div className="relative select-none">
      {/* Click sound */}
      <audio ref={audioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRl4FAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YToFAACAgICAgICAgICAgICAgICAgICAgICAgH9/f39/f39/f3+AgICAgICBgYGBgYGCgoKCgoKDg4ODg4OEhISEhISFhYWFhYWGhoaGhoaHh4eHh4iIiIiIiYmJiYmKioqKioqLi4uLi4yMjIyMjY2NjY2Ojo6Ojo+Pj4+PkJCQkJCRkZGRkZKSkpKSk5OTk5OTlJSUlJSVlZWVlZaWlpaWl5eXl5eYmJiYmJmZmZmZmpqampqbm5ubm5ycnJycnZ2dnZ2enp6enp+fn5+foKCgoKChoaGhoaKioqKio6Ojo6OkpKSkpKWlpaWlpqampqanp6enp6ioqKioqampqamqqqqqqqurq6urrKysrKytra2tra6urq6ur6+vr6+wsLCwsLGxsbGxsrKysrKzs7Ozs7S0tLS0tbW1tbW2tra2tre3t7e3uLi4uLi5ubm5ubq6urq6u7u7u7u8vLy8vL29vb29vr6+vr6/v7+/v8DAwMDAwcHBwcHCwsLCwsPDw8PDxMTExMTFxcXFxcbGxsbGx8fHx8fIyMjIyMnJycnJysrKysrLy8vLy8zMzMzMzc3Nzc3Ozs7Ozs/Pz8/P0NDQ0NDR0dHR0dLS0tLS09PT09PU1NTU1NXV1dXV1tbW1tbX19fX19jY2NjY2dnZ2dna2tra2tvb29vb3Nzc3Nzd3d3d3d7e3t7e39/f39/g4ODg4OHh4eHh4uLi4uLj4+Pj4+Tk5OTk5eXl5eXm5ubm5ufn5+fn6Ojo6Ojp6enp6erq6urq6+vr6+vs7Ozs7O3t7e3t7u7u7u7v7+/v7/Dw8PDw8fHx8fHy8vLy8vPz8/Pz9PT09PT19fX19fb29vb29/f39/f4+Pj4+Pj5+fn5+fn6+vr6+vr7+/v7+/v8/Pz8/Pz9/f39/f3+/v7+/v7//////////////////v7+/v7+/f39/f39/Pz8/Pz8+/v7+/v7+vr6+vr6+fn5+fn5+Pj4+Pj49/f39/f39vb29vb29fX19fX19PT09PT08/Pz8/Pz8vLy8vLy8fHx8fHx8PDw8PDw7+/v7+/v7u7u7u7u7e3t7e3t7Ozs7Ozs6+vr6+vr6urq6urq6enp6enp6Ojo6Ojo5+fn5+fn5ubm5ubm5eXl5eXl5OTk5OTk4+Pj4+Pj4uLi4uLi4eHh4eHh4ODg4ODg39/f39/f3t7e3t7e3d3d3d3d3Nzc3Nzc29vb29vb2tra2tra2dnZ2dnZ2NjY2NjY19fX19fX1tbW1tbW1dXV1dXV1NTU1NTU09PT09PT0tLS0tLS0dHR0dHR0NDQ0NDQz8/Pz8/Pzs7Ozs7Ozc3Nzc3NzMzMzMzMy8vLy8vLysrKysrKycnJycnJyMjIyMjIx8fHx8fHxsbGxsbGxcXFxcXFxMTExMTEw8PDw8PDwsLCwsLCwcHBwcHBwMDAwMDAv7+/v7+/vr6+vr6+vb29vb29vLy8vLy8u7u7u7u7urq6urq6ubm5ubm5uLi4uLi4t7e3t7e3tra2tra2tbW1tbW1tLS0tLS0s7Ozs7Ozs7Ozs7KysrKysrKysbGxsbGxsLCwsLCwr6+vr6+vrq6urq6ura2tra2trKysrKysq6urq6urqqqqqqqqq6urq6urrKysrKysra2tra2trq6urq6ur6+vr6+vsLCwsLCwsbGxsbGxsrKysrKys7Ozs7Ozu7u7u7u7v7+/v7+/xMTExMTE" type="audio/wav" />
      </audio>
      
      <svg
        width="300"
        height="400"
        viewBox="0 0 300 400"
        className="overflow-visible"
      >
        {/* Glow effect when on */}
        {isOn && (
          <defs>
            <radialGradient id="lampGlow" cx="50%" cy="30%" r="60%">
              <stop offset="0%" stopColor={glowColor} stopOpacity="0.6" />
              <stop offset="50%" stopColor={glowColor} stopOpacity="0.2" />
              <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="8" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        )}

        {/* Lamp glow */}
        {isOn && (
          <ellipse
            cx="150"
            cy="120"
            rx="120"
            ry="100"
            fill="url(#lampGlow)"
            className="transition-opacity duration-500"
          />
        )}

        {/* Lamp base */}
        <ellipse
          cx="150"
          cy="370"
          rx="60"
          ry="15"
          fill="#2a3441"
          stroke="#3d4a5c"
          strokeWidth="2"
        />

        {/* Lamp stand */}
        <rect
          x="140"
          y="180"
          width="20"
          height="190"
          fill="#2a3441"
          stroke="#3d4a5c"
          strokeWidth="2"
          rx="3"
        />

        {/* Lamp shade */}
        <path
          d="M 80 180 L 100 60 L 200 60 L 220 180 Z"
          fill="#2a3441"
          stroke="#3d4a5c"
          strokeWidth="2"
        />

        {/* Inner shade / light area */}
        <path
          d="M 90 170 L 105 70 L 195 70 L 210 170 Z"
          fill={isOn ? lightColor : "#1a2330"}
          className="transition-all duration-300"
          style={{
            filter: isOn ? "url(#glow)" : "none"
          }}
        />

        {/* Lamp bulb */}
        <ellipse
          cx="150"
          cy="140"
          rx="25"
          ry="30"
          fill={isOn ? lightColor : "#3d4a5c"}
          className="transition-all duration-300"
          style={{
            filter: isOn ? `drop-shadow(0 0 20px ${lightColor})` : "none"
          }}
        />

        {/* Eyes */}
        <g
          className="transition-transform duration-500"
          style={{
            transform: isOn ? "rotate(0deg)" : "rotate(180deg)",
            transformOrigin: "150px 120px"
          }}
        >
          {/* Left eye */}
          <ellipse cx="135" cy="115" rx="8" ry="10" fill="#1a2330" />
          <ellipse cx="135" cy="112" rx="4" ry="5" fill="#fff" />
          
          {/* Right eye */}
          <ellipse cx="165" cy="115" rx="8" ry="10" fill="#1a2330" />
          <ellipse cx="165" cy="112" rx="4" ry="5" fill="#fff" />
        </g>

        {/* Pull cord */}
        <path
          ref={pullCordRef}
          d="M 150 180 Q 150 200 150 220"
          stroke="#5a6a7a"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />

        {/* Pull handle */}
        <circle
          ref={pullHandleRef}
          cx="150"
          cy="230"
          r="12"
          fill="#3d4a5c"
          stroke="#5a6a7a"
          strokeWidth="2"
          className="cursor-grab active:cursor-grabbing"
          style={{ touchAction: "none" }}
        />
        
        {/* Pull handle highlight */}
        <circle
          cx="147"
          cy="227"
          r="4"
          fill="#5a6a7a"
          pointerEvents="none"
        />
      </svg>

      {/* Instructions */}
      <p className="text-center text-sm mt-4 text-[#5a6a7a]">
        拖拽拉绳开关灯
      </p>
    </div>
  )
}
