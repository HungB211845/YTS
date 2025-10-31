"use client"

import { useState } from "react"
import { useSettings } from "@/lib/settings-context"
import { useTheme } from "@/lib/theme-context"

export function SettingsPanel() {
  const { settings, updateSettings } = useSettings()
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = useState<"general" | "download" | "network" | "integration">("general")

  const tabs = [
    { id: "general" as const, label: "General" },
    { id: "download" as const, label: "Download" },
    { id: "network" as const, label: "Network" },
    { id: "integration" as const, label: "Integration" },
  ]

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-border">
        <div className="flex gap-4 px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {activeTab === "general" && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <label className="block text-sm font-medium mb-2">Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as "light" | "dark")}
                className="px-3 py-2 rounded-md border border-input bg-background text-foreground"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.autoCapture}
                  onChange={(e) => updateSettings({ autoCapture: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Auto-capture clipboard</span>
              </label>
            </div>
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.autoFetchMetadata}
                  onChange={(e) => updateSettings({ autoFetchMetadata: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Auto-fetch metadata</span>
              </label>
            </div>
          </div>
        )}

        {activeTab === "download" && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-4 bg-muted rounded-lg">
              <h3 className="text-sm font-medium mb-2">Local Download Folder</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Videos are automatically saved to MinIO storage and copied to:
              </p>
              <code className="block px-3 py-2 bg-background rounded border border-border text-sm font-mono">
                ./downloads/&#123;platform&#125;/&#123;video_id&#125;.mp4
              </code>
              <p className="text-xs text-muted-foreground mt-2">
                Files are organized by platform (youtube, auto, misc, etc.) in the downloads folder in your project directory.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Max concurrent downloads</label>
              <input
                type="number"
                value={settings.maxConcurrent}
                onChange={(e) => updateSettings({ maxConcurrent: Number.parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Global speed limit (KB/s)</label>
              <input
                type="number"
                value={settings.speedLimit}
                onChange={(e) => updateSettings({ speedLimit: Number.parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Preferred format</label>
              <select
                value={settings.preferredFormat}
                onChange={(e) => updateSettings({ preferredFormat: e.target.value })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground"
              >
                <option value="mp4-1080p">MP4 1080p</option>
                <option value="mp4-720p">MP4 720p</option>
                <option value="mp3">MP3 Audio</option>
              </select>
            </div>
          </div>
        )}

        {activeTab === "network" && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <label className="block text-sm font-medium mb-2">Proxy list</label>
              <textarea
                value={settings.proxyList}
                onChange={(e) => updateSettings({ proxyList: e.target.value })}
                placeholder="One proxy per line"
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground font-mono text-sm"
                rows={4}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Timeout (seconds)</label>
              <input
                type="number"
                value={settings.timeout}
                onChange={(e) => updateSettings({ timeout: Number.parseInt(e.target.value) })}
                className="w-full px-3 py-2 rounded-md border border-input bg-background text-foreground"
              />
            </div>
          </div>
        )}

        {activeTab === "integration" && (
          <div className="space-y-6 max-w-2xl">
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.mockS3Upload}
                  onChange={(e) => updateSettings({ mockS3Upload: e.target.checked })}
                  className="h-4 w-4"
                />
                <span className="text-sm">Enable mock S3 upload</span>
              </label>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Integration settings allow you to configure external services and upload destinations for your
                downloads.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
