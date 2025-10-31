"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useJobStore } from "@/lib/job-store"
import { Clipboard, Plus, RefreshCw } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface ToolbarProps {
  onPasteMultiple: () => void
}

export function Toolbar({ onPasteMultiple }: ToolbarProps) {
  const [singleUrl, setSingleUrl] = useState("")
  const [channelUrl, setChannelUrl] = useState("")
  const [isAddingJob, setIsAddingJob] = useState(false)
  const [isSyncingChannel, setIsSyncingChannel] = useState(false)
  // @ts-ignore
  const { addJob, syncChannel } = useJobStore()

  const handleAddLink = async () => {
    if (singleUrl.trim() && !isAddingJob) {
      setIsAddingJob(true)
      try {
        await addJob(singleUrl.trim())
        toast({
          title: "Success",
          description: "Video download started",
        })
        setSingleUrl("")
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to add download. Please check the URL and try again.",
          variant: "destructive",
        })
      } finally {
        setIsAddingJob(false)
      }
    }
  }

  const handleSyncChannel = async () => {
    if (channelUrl.trim() && !isSyncingChannel) {
      setIsSyncingChannel(true)
      try {
        await syncChannel(channelUrl.trim());
        toast({
          title: "Success",
          description: "Channel sync started",
        })
        setChannelUrl("")
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to sync channel. Please check the URL and try again.",
          variant: "destructive",
        })
      } finally {
        setIsSyncingChannel(false)
      }
    }
  }

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text.includes('youtube.com/') || text.includes('tiktok.com/')) {
          if (text.includes('/@') || text.includes('/c/') || text.includes('/channel/')) {
              setChannelUrl(text);
          } else {
              setSingleUrl(text);
          }
      } else {
        setSingleUrl(text);
      }
    } catch (err) {
      console.error("Failed to read clipboard:", err)
    }
  }

  return (
    <div className="border-b border-border bg-card p-4 space-y-2">
      <div className="flex gap-2">
        <Input
          placeholder="Paste a single video URL here..."
          value={singleUrl}
          onChange={(e) => setSingleUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !isAddingJob && handleAddLink()}
          className="flex-1"
          disabled={isAddingJob}
        />
        <Button onClick={handleAddLink} variant="default" size="sm" disabled={isAddingJob || !singleUrl.trim()}>
          <Plus className="mr-2 h-4 w-4" />
          {isAddingJob ? "Adding..." : "Add Link"}
        </Button>
        <Button onClick={onPasteMultiple} variant="outline" size="sm">
          Paste Multiple
        </Button>
      </div>
      <div className="flex gap-2">
        <Input
          placeholder="Paste a Channel URL here to sync all videos..."
          value={channelUrl}
          onChange={(e) => setChannelUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !isSyncingChannel && handleSyncChannel()}
          className="flex-1"
          disabled={isSyncingChannel}
        />
        <Button onClick={handleSyncChannel} variant="secondary" size="sm" disabled={isSyncingChannel || !channelUrl.trim()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          {isSyncingChannel ? "Syncing..." : "Sync Channel"}
        </Button>
        <Button onClick={handlePasteFromClipboard} variant="outline" size="sm" className="w-[200px]">
          <Clipboard className="mr-2 h-4 w-4" />
          Paste from Clipboard
        </Button>
      </div>
    </div>
  )
}
