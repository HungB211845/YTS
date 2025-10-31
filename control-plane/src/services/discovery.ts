import { ulid } from 'ulid';
import { spawn } from 'node:child_process';

async function dumpJson(args: string[]): Promise<any[]> {
  return await new Promise((resolve, reject) => {
    const p = spawn('yt-dlp', args);
    let out = '';
    p.stdout.on('data', (d: any) => (out += d.toString()));
    p.stderr.on('data', (d: any) => {});
    p.on('close', (code: number | null) => {
      if (code === 0) {
        const lines = out.trim().split('\n').filter(Boolean);
        resolve(lines.map((l) => JSON.parse(l)));
      } else reject(new Error('yt-dlp failed'));
    });
  });
}

export const discovery = {
  async listChannelItems(platform: string, handle: string, since?: string) {
    if (platform !== 'youtube') throw new Error('demo: youtube only');
    const url = handle.startsWith('UC') ? `https://www.youtube.com/channel/${handle}` : `https://www.youtube.com/@${handle}`;
    const rows = await dumpJson(['--ignore-errors', '--flat-playlist', '--dump-json', url]);
    return rows.map((r: any) => ({ platform, source_id: r.id, url: `https://www.youtube.com/watch?v=${r.id}`, title: r.title, published_at: r.upload_date }));
  },
  toJob(item: any, options: any) {
    return {
      job_id: ulid(),
      platform: item.platform,
      source_id: item.source_id,
      url: item.url,
      options,
      storage: { bucket: process.env.S3_BUCKET, prefix: `${item.platform}/${item.source_id}/` },
      trace: { ts: Date.now() }
    };
  },
  singleUrlToJob(url: string, options: any) {
    return { job_id: ulid(), platform: 'auto', source_id: null, url, options, storage: { bucket: process.env.S3_BUCKET, prefix: 'misc/' }, trace: { ts: Date.now() } };
  }
};
