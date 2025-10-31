"use client"

import { useJobStore } from "@/lib/job-store"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { formatBytes } from "@/lib/format-utils"

interface JobDrawerProps {
  jobId: string
  onClose: () => void
}

export function JobDrawer({ jobId, onClose }: JobDrawerProps) {
  const { jobs, updateJobFormat } = useJobStore()
  const job = jobs.find((j) => j.id === jobId)

  if (!job) return null

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative ml-auto w-96 bg-card border-l border-border overflow-auto">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card p-4">
          <h2 className="font-semibold">Job Details</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 space-y-6">
          {/* Metadata */}
          <div>
            <h3 className="font-semibold text-sm mb-3">Metadata</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-muted-foreground">Title</p>
                <p className="font-medium">{job.title}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Author</p>
                <p className="font-medium">{job.author || "Unknown"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Published</p>
                <p className="font-medium">{job.publishDate || "Unknown"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Description</p>
                <p className="font-medium text-xs line-clamp-3">{job.description || "No description"}</p>
              </div>
            </div>
          </div>

          {/* Format Selection */}
          <div>
            <h3 className="font-semibold text-sm mb-3">Format</h3>
            <select
              value={job.format}
              onChange={(e) => updateJobFormat(job.id, e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm"
            >
              <option value="mp4-1080p">MP4 1080p</option>
              <option value="mp4-720p">MP4 720p</option>
              <option value="mp4-480p">MP4 480p</option>
              <option value="mp3">MP3 Audio Only</option>
            </select>
          </div>

          {/* Output */}
          <div>
            <h3 className="font-semibold text-sm mb-3">Output</h3>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-muted-foreground">Filename</p>
                <p className="font-mono text-xs bg-muted p-2 rounded">{job.title}.mp4</p>
              </div>
              <div>
                <p className="text-muted-foreground">Size</p>
                <p className="font-medium">{formatBytes(job.totalSize)}</p>
              </div>
            </div>
          </div>

          {/* Logs */}
          <div>
            <h3 className="font-semibold text-sm mb-3">Logs</h3>
            <div className="bg-muted p-2 rounded text-xs font-mono space-y-1 max-h-40 overflow-auto">
              <p className="text-muted-foreground">[{new Date().toLocaleTimeString()}] Job started</p>
              <p className="text-muted-foreground">[{new Date().toLocaleTimeString()}] Fetching metadata...</p>
              <p className="text-muted-foreground">[{new Date().toLocaleTimeString()}] Downloading...</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="flex-1" onClick={onClose}>
              Apply
            </Button>
            <Button variant="outline" className="flex-1 bg-transparent" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
