"use client"

import { create } from "zustand"
import type { Job } from "./types"
import { getJobs, addJob as apiAddJob, syncChannel as apiSyncChannel } from "./api"

interface JobStore {
  jobs: Job[]
  fetchJobs: () => Promise<void>
  addJob: (url: string) => Promise<void>
  syncChannel: (channelUrl: string) => Promise<void>
  pauseJob: (id: string) => void
  resumeJob: (id: string) => void
  cancelJob: (id: string) => void
  updateJobFormat: (id: string, format: string) => void
  pauseAllJobs: () => void
  resumeAllJobs: () => void
}

export const useJobStore = create<JobStore>((set, get) => ({
  jobs: [],

  fetchJobs: async () => {
    const jobs = await getJobs();
    set({ jobs });
  },

  addJob: async (url: string) => {
    try {
      await apiAddJob(url);
      await get().fetchJobs();
    } catch (error: any) {
      console.error("Failed to add job:", error);
      throw new Error(error.message || "Failed to add download job");
    }
  },

  syncChannel: async (channelUrl: string) => {
    try {
      const url = new URL(channelUrl);
      let platform = '';
      let handle = '';

      if (url.hostname.includes('youtube.com')) {
        platform = 'youtube';
        const pathParts = url.pathname.split('/');
        const handleIndex = pathParts.findIndex(p => p.startsWith('@') || p === 'channel' || p === 'c');
        if (handleIndex !== -1) {
            handle = pathParts[handleIndex + 1] || pathParts[handleIndex];
        }
      } else if (url.hostname.includes('tiktok.com')) {
        platform = 'tiktok';
        const pathParts = url.pathname.split('/');
        const handleIndex = pathParts.findIndex(p => p.startsWith('@'));
        if (handleIndex !== -1) {
            handle = pathParts[handleIndex];
        }
      }

      if (!platform || !handle) {
        throw new Error('Could not parse channel URL');
      }

      await apiSyncChannel(platform, handle);
      setTimeout(() => get().fetchJobs(), 1000);

    } catch (error: any) {
      console.error("Failed to sync channel:", error);
      throw new Error(error.message || "Failed to sync channel");
    }
  },

  // TODO: Implement backend functionality for these actions
  pauseJob: (id: string) => {
    console.log("Pause job not implemented on backend yet for id:", id);
  },

  resumeJob: (id: string) => {
    console.log("Resume job not implemented on backend yet for id:", id);
  },

  cancelJob: (id: string) => {
    console.log("Cancel job not implemented on backend yet for id:", id);
  },

  updateJobFormat: (id: string, format: string) => {
    console.log("Update job format not implemented on backend yet for id:", id);
  },

  pauseAllJobs: () => {
    console.log("Pause all jobs not implemented on backend yet.");
  },

  resumeAllJobs: () => {
    console.log("Resume all jobs not implemented on backend yet.");
  },
}))
