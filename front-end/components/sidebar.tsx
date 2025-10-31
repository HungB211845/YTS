"use client"

import { Button } from "@/components/ui/button"
import { useJobStore } from "@/lib/job-store"
import { Download, CheckCircle, XCircle, Pause, Settings } from "lucide-react"

interface SidebarProps {
  activeSection: string
  onSectionChange: (section: "queue" | "completed" | "failed" | "paused" | "settings") => void
}

export function Sidebar({ activeSection, onSectionChange }: SidebarProps) {
  const { jobs } = useJobStore()

  const queueCount = jobs.filter((j) =>
    ["waiting", "fetching", "selecting", "downloading", "merging", "uploading"].includes(j.status),
  ).length
  const completedCount = jobs.filter((j) => j.status === "completed").length
  const failedCount = jobs.filter((j) => j.status === "failed").length
  const pausedCount = jobs.filter((j) => j.status === "paused").length

  const sections = [
    { id: "queue" as const, label: "Queue", icon: Download, count: queueCount },
    { id: "completed" as const, label: "Completed", icon: CheckCircle, count: completedCount },
    { id: "failed" as const, label: "Failed", icon: XCircle, count: failedCount },
    { id: "paused" as const, label: "Paused", icon: Pause, count: pausedCount },
  ]

  return (
    <aside className="w-48 border-r border-border bg-sidebar">
      <div className="p-4">
        <h1 className="text-lg font-bold text-sidebar-foreground">DownloaderX</h1>
      </div>

      <nav className="space-y-1 px-2">
        {sections.map(({ id, label, icon: Icon, count }) => (
          <Button
            key={id}
            variant={activeSection === id ? "default" : "ghost"}
            className="w-full justify-start"
            onClick={() => onSectionChange(id)}
          >
            <Icon className="mr-2 h-4 w-4" />
            <span className="flex-1 text-left">{label}</span>
            <span className="text-xs font-semibold">{count}</span>
          </Button>
        ))}
      </nav>

      <div className="absolute bottom-4 left-2 right-2">
        <Button
          variant={activeSection === "settings" ? "default" : "ghost"}
          className="w-full justify-start"
          onClick={() => onSectionChange("settings")}
        >
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Button>
      </div>
    </aside>
  )
}
