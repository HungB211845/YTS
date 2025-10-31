"use client"

import { useEffect } from "react"
import { useJobStore } from "./job-store"

export function useKeyboardShortcuts(onFocusSearch: () => void, onOpenSettings: () => void, onSelectAll: () => void) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0
      const modifier = isMac ? e.metaKey : e.ctrlKey

      // Cmd/Ctrl+F = focus search
      if (modifier && e.key === "f") {
        e.preventDefault()
        onFocusSearch()
      }

      // Cmd/Ctrl+I = open settings
      if (modifier && e.key === "i") {
        e.preventDefault()
        onOpenSettings()
      }

      // Cmd/Ctrl+A = select all
      if (modifier && e.key === "a") {
        e.preventDefault()
        onSelectAll()
      }

      // Space = pause/resume selected job
      if (e.key === " " && e.target === document.body) {
        e.preventDefault()
        const { jobs, pauseJob, resumeJob } = useJobStore.getState()
        // Implementation would go here
      }

      // Delete = cancel selected job
      if (e.key === "Delete") {
        e.preventDefault()
        // Implementation would go here
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onFocusSearch, onOpenSettings, onSelectAll])
}
