import { Music, Play, Music2 } from "lucide-react"

export function getPlatformIcon(platform: string) {
  switch (platform) {
    case "youtube":
      return (props: any) => (
        <div className="w-5 h-5 bg-red-600 rounded-sm flex items-center justify-center" {...props}>
          <Play className="w-3 h-3 text-white fill-white" />
        </div>
      )
    case "tiktok":
      return (props: any) => (
        <div className="w-5 h-5 bg-black rounded-full flex items-center justify-center" {...props}>
          <Music2 className="w-3 h-3 text-white" />
        </div>
      )
    case "douyin":
      return (props: any) => (
        <div
          className="w-5 h-5 bg-gradient-to-r from-cyan-500 to-pink-500 rounded-full flex items-center justify-center"
          {...props}
        >
          <Music2 className="w-3 h-3 text-white" />
        </div>
      )
    default:
      return Music
  }
}
