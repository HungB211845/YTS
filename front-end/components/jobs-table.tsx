"use client"

import { useState, useMemo, useRef, useEffect } from "react"
import { useJobStore } from "@/lib/job-store"
import { JobRow } from "./job-row"
import { Search } from "lucide-react"

interface JobsTableProps {
  section: "queue" | "completed" | "failed" | "paused"
  onSelectJob: (id: string) => void
  selectedJobId: string | null
}

export function JobsTable({ section, onSelectJob, selectedJobId }: JobsTableProps) {
  const { jobs } = useJobStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<"speed" | "percentage" | "size" | "eta">("percentage")
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0
      const modifier = isMac ? e.metaKey : e.ctrlKey

      if (modifier && e.key === "f") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const filteredJobs = useMemo(() => {
    let filtered = jobs.filter((job) => {
      const statusMap = {
        queue: ["waiting", "fetching", "selecting", "downloading", "merging", "uploading"],
        completed: ["completed"],
        failed: ["failed"],
        paused: ["paused"],
      }
      return statusMap[section].includes(job.status)
    })

    if (searchTerm) {
      filtered = filtered.filter(
        (job) =>
          job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          job.id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "speed":
          return b.speed - a.speed
        case "percentage":
          return b.percentage - a.percentage
        case "size":
          return b.totalSize - a.totalSize
        case "eta":
          return a.eta - b.eta
        default:
          return 0
      }
    })
  }, [jobs, section, searchTerm, sortBy])

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border bg-card p-4">
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by title or ID... (Cmd/Ctrl+F)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-md border border-input bg-background text-foreground placeholder-muted-foreground"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-2 rounded-md border border-input bg-background text-foreground"
          >
            <option value="percentage">Sort by Progress</option>
            <option value="speed">Sort by Speed</option>
            <option value="size">Sort by Size</option>
            <option value="eta">Sort by ETA</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {filteredJobs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">No jobs in this section</div>
        ) : (
          <div className="space-y-1 p-2">
            {filteredJobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                isSelected={selectedJobId === job.id}
                onSelect={() => onSelectJob(job.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
