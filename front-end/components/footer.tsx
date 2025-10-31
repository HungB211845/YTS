"use client"

import { useJobStore } from "@/lib/job-store"
import { Button } from "@/components/ui/button"
import { Pause, Play } from "lucide-react"
import { formatSpeed } from "@/lib/format-utils"

export function Footer() {
  const { jobs, pauseAllJobs, resumeAllJobs } = useJobStore()

  const runningJobs = jobs.filter((j) => ["downloading", "uploading"].includes(j.status)).length
  const totalBandwidth = jobs.reduce((sum, j) => sum + j.speed, 0)
  const failedToday = jobs.filter((j) => j.status === "failed").length

  return (
    <div className="border-t border-border bg-card p-3">
      <div className="flex items-center justify-between text-sm">
        <div className="flex gap-6 text-muted-foreground">
          <span>Total: {jobs.length} jobs</span>
          <span>Running: {runningJobs}</span>
          <span>Bandwidth: {formatSpeed(totalBandwidth)}</span>
          <span>Failed today: {failedToday}</span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={pauseAllJobs}>
            <Pause className="mr-2 h-4 w-4" />
            Pause All
          </Button>
          <Button size="sm" variant="outline" onClick={resumeAllJobs}>
            <Play className="mr-2 h-4 w-4" />
            Resume All
          </Button>
        </div>
      </div>
    </div>
  )
}
