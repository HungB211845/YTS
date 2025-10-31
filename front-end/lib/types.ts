export interface Job {
  id: string
  url: string
  title: string
  author?: string
  publishDate?: string
  description?: string
  platform: "youtube" | "tiktok" | "douyin"
  status:
    | "waiting"
    | "fetching"
    | "selecting"
    | "downloading"
    | "merging"
    | "uploading"
    | "completed"
    | "failed"
    | "paused"
    | "canceled"
  percentage: number
  downloadedSize: number
  totalSize: number
  speed: number // bytes per second
  eta: number // seconds
  format: string
  thumbnail?: string
}

export interface Settings {
  autoCapture: boolean
  autoFetchMetadata: boolean
  maxConcurrent: number
  speedLimit: number
  preferredFormat: string
  proxyList: string
  timeout: number
  mockS3Upload: boolean
}
