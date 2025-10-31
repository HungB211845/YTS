"use client"

import { useState, useEffect } from "react"
import { Toolbar } from "@/components/toolbar"
import { Sidebar } from "@/components/sidebar"
import { JobsTable } from "@/components/jobs-table"
import { JobDrawer } from "@/components/job-drawer"
import { SettingsPanel } from "@/components/settings-panel"
import { Footer } from "@/components/footer"
import { MultiUrlModal } from "@/components/multi-url-modal"
import { useJobStore } from "@/lib/job-store"
import { useTheme } from "@/lib/theme-context"

const POLLING_INTERVAL = 3000; // 3 seconds

export default function Home() {
  const [activeSection, setActiveSection] = useState<"queue" | "completed" | "failed" | "paused" | "settings">("queue")
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null)
  const [showMultiUrlModal, setShowMultiUrlModal] = useState(false)
  const [previousCompletedCount, setPreviousCompletedCount] = useState(0)
  const { fetchJobs, jobs } = useJobStore()
  const { theme } = useTheme()

  // Initial fetch and polling
  useEffect(() => {
    // Fetch immediately on mount
    fetchJobs();

    // Then set up the interval for polling
    const intervalId = setInterval(fetchJobs, POLLING_INTERVAL);

    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, [fetchJobs]);

  // Auto-switch to Completed section when new jobs complete
  useEffect(() => {
    const completedJobs = jobs.filter(job => job.status === 'completed');
    const currentCompletedCount = completedJobs.length;

    // If completed count increased and user is viewing queue, switch to completed
    if (currentCompletedCount > previousCompletedCount && activeSection === 'queue') {
      setActiveSection('completed');
    }

    setPreviousCompletedCount(currentCompletedCount);
  }, [jobs, activeSection, previousCompletedCount]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Toolbar onPasteMultiple={() => setShowMultiUrlModal(true)} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />

        <main className="flex-1 overflow-auto">
          {activeSection === "settings" ? (
            <SettingsPanel />
          ) : (
            <JobsTable section={activeSection} onSelectJob={setSelectedJobId} selectedJobId={selectedJobId} />
          )}
        </main>

        {selectedJobId && <JobDrawer jobId={selectedJobId} onClose={() => setSelectedJobId(null)} />} 
      </div>

      <Footer />

      {showMultiUrlModal && <MultiUrlModal onClose={() => setShowMultiUrlModal(false)} />}
    </div>
  )
}
