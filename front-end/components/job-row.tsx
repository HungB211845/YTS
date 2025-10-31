"use client"

import type { Job } from "@/lib/types"
import { useJobStore } from "@/lib/job-store"
import { Button } from "@/components/ui/button"
import { Pause, Play, X, Download, AlertCircle } from "lucide-react"
import { getPlatformIcon } from "@/lib/platform-icons"
import { formatBytes, formatSpeed, formatETA } from "@/lib/format-utils"

interface JobRowProps {
  job: Job
  isSelected: boolean
  onSelect: () => void
}

export function JobRow({ job, isSelected, onSelect }: JobRowProps) {
  const { pauseJob, resumeJob, cancelJob } = useJobStore()
  const PlatformIcon = getPlatformIcon(job.platform)

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      waiting: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      fetching: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      selecting: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
      downloading: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
      merging: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      uploading: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      completed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      failed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      paused: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
      canceled: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    }
    return colors[status] || colors.waiting
  }

  const getProgressBarColor = (status: string) => {
    const colors: Record<string, string> = {
      downloading: "bg-cyan-500",
      completed: "bg-green-500",
      failed: "bg-red-500",
      paused: "bg-gray-500",
      default: "bg-blue-500",
    }
    return colors[status] || colors.default
  }

  return (
    <div
      onClick={onSelect}
      className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
        isSelected ? "border-primary bg-primary/10 shadow-md" : "border-border bg-card hover:bg-muted hover:shadow-sm"
      }`}
    >
      <div className="flex items-center gap-3 mb-2">
        <input type="checkbox" checked={isSelected} onChange={() => {}} className="h-4 w-4 cursor-pointer" />
        <PlatformIcon className="h-5 w-5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium truncate text-sm">{job.title}</p>
          <p className="text-xs text-muted-foreground">{job.id}</p>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-semibold whitespace-nowrap ${getStatusColor(job.status)}`}>
          {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
        </span>
      </div>

      <div className="mb-2">
        <div className="flex justify-between text-xs text-muted-foreground mb-1">
          <span>{job.percentage}%</span>
          <span>
            {formatBytes(job.downloadedSize)} / {formatBytes(job.totalSize)}
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${getProgressBarColor(job.status)}`}
            style={{ width: `${job.percentage}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
        <span>{formatSpeed(job.speed)}</span>
        <span>ETA: {formatETA(job.eta)}</span>
      </div>

      <div className="flex gap-1">
        {job.status === "downloading" || job.status === "uploading" ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              pauseJob(job.id)
            }}
            className="h-7 px-2 hover:bg-muted"
            title="Pause (Space)"
          >
            <Pause className="h-3 w-3" />
          </Button>
        ) : job.status === "paused" ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              resumeJob(job.id)
            }}
            className="h-7 px-2 hover:bg-muted"
            title="Resume (Space)"
          >
            <Play className="h-3 w-3" />
          </Button>
        ) : null}

        {job.status !== "completed" && job.status !== "failed" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              cancelJob(job.id)
            }}
            className="h-7 px-2 hover:bg-muted"
            title="Cancel (Delete)"
          >
            <X className="h-3 w-3" />
          </Button>
        )}

        {job.status === "completed" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              // Trigger download via backend
              const downloadUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1'}/videos/${job.id}/download`
              window.open(downloadUrl, '_blank')
            }}
            className="h-7 px-2 hover:bg-muted"
            title="Download Video"
          >
            <Download className="h-3 w-3" />
          </Button>
        )}

        {job.status === "failed" && (
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => e.stopPropagation()}
            className="h-7 px-2 hover:bg-muted"
            title="View Error"
          >
            <AlertCircle className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  )
}
