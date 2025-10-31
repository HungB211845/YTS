"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect } from "react"
import type { Settings } from "./types"

interface SettingsContextType {
  settings: Settings
  updateSettings: (updates: Partial<Settings>) => void
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined)

const defaultSettings: Settings = {
  autoCapture: true,
  autoFetchMetadata: true,
  maxConcurrent: 3,
  speedLimit: 0,
  preferredFormat: "mp4-1080p",
  proxyList: "",
  timeout: 30,
  mockS3Upload: false,
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem("settings")
    if (stored) {
      setSettings(JSON.parse(stored))
    }
  }, [])

  const updateSettings = (updates: Partial<Settings>) => {
    const newSettings = { ...settings, ...updates }
    setSettings(newSettings)
    if (mounted) {
      localStorage.setItem("settings", JSON.stringify(newSettings))
    }
  }

  return <SettingsContext.Provider value={{ settings, updateSettings }}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error("useSettings must be used within SettingsProvider")
  }
  return context
}
