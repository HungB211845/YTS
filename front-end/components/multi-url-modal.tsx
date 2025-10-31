"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useJobStore } from "@/lib/job-store"
import { X } from "lucide-react"

interface MultiUrlModalProps {
  onClose: () => void
}

export function MultiUrlModal({ onClose }: MultiUrlModalProps) {
  const [urls, setUrls] = useState("")
  const [format, setFormat] = useState("mp4-1080p")
  const { addJob } = useJobStore()

  const handleAddToQueue = () => {
    const urlList = urls
      .split("\n")
      .map((u) => u.trim())
      .filter((u) => u.length > 0)

    urlList.forEach((url) => addJob(url))
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-lg shadow-lg w-96 max-h-96 flex flex-col">
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="font-semibold">Paste Multiple URLs</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">URLs (one per line)</label>
            <textarea
              value={urls}
              onChange={(e) => setUrls(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground font-mono text-sm"
              rows={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Default format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground text-sm"
            >
              <option value="mp4-1080p">MP4 1080p</option>
              <option value="mp4-720p">MP4 720p</option>
              <option value="mp4-480p">MP4 480p</option>
              <option value="mp3">MP3 Audio Only</option>
            </select>
          </div>
        </div>

        <div className="border-t border-border p-4 flex gap-2">
          <Button className="flex-1" onClick={handleAddToQueue}>
            Add to Queue
          </Button>
          <Button variant="outline" className="flex-1 bg-transparent" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  )
}
