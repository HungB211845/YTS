
import type { Job } from "./types"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1"

export async function getJobs(): Promise<Job[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/jobs`)
    if (!response.ok) {
      throw new Error("Failed to fetch jobs")
    }
    const jobs = await response.json()
    return jobs
  } catch (error) {
    console.error("Error fetching jobs:", error)
    return []
  }
}

export async function addJob(url: string, options: any = {}): Promise<{ accepted: boolean; job_id: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/jobs/download`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url, options }),
    })
    if (!response.ok) {
      throw new Error("Failed to add job")
    }
    return await response.json()
  } catch (error) {
    console.error("Error adding job:", error)
    throw error
  }
}

export async function syncChannel(platform: string, handle: string): Promise<{ accepted: boolean }> {
  try {
    const response = await fetch(`${API_BASE_URL}/channels/${platform}/${handle}/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}), 
    });
    if (!response.ok) {
      throw new Error('Failed to sync channel');
    }
    return await response.json();
  } catch (error) {
    console.error(`Error syncing channel ${platform}/${handle}:`, error);
    throw error;
  }
}
