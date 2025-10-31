import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { queue } from './services/queue.js';
import { discovery } from './services/discovery.js';
import { PrismaClient } from '@prisma/client';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';

// TODO: Move Prisma client to a dedicated DB service with proper connection management.
const prisma = new PrismaClient();

// Initialize S3 client for MinIO
const s3Client = new S3Client({
  endpoint: process.env.S3_ENDPOINT || 'http://minio:9000',
  region: process.env.S3_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
    secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
  },
  forcePathStyle: true, // Required for MinIO
});

// Create or get the default channel for miscellaneous videos
let defaultChannelId: string | null = null;

async function ensureDefaultChannel() {
  try {
    let channel = await prisma.channel.findUnique({
      where: {
        platform_handle: {
          platform: 'misc',
          handle: 'miscellaneous',
        },
      },
    });

    if (!channel) {
      channel = await prisma.channel.create({
        data: {
          platform: 'misc',
          handle: 'miscellaneous',
        },
      });
      console.log('Created default "Miscellaneous" channel');
    }

    defaultChannelId = channel.id;
  } catch (error) {
    console.error('Failed to ensure default channel:', error);
    throw error;
  }
}

// Map database status to frontend status
function mapStatus(dbStatus: string): string {
  const statusMap: Record<string, string> = {
    'NEW': 'waiting',
    'PENDING': 'waiting',
    'DOWNLOADING': 'downloading',
    'PROCESSING': 'downloading',
    'COMPLETED': 'completed',
    'FAILED': 'failed',
    'ERROR': 'failed',
  };
  return statusMap[dbStatus] || dbStatus.toLowerCase();
}

export async function registerRoutes(app: FastifyInstance) {
  // Ensure default channel exists
  await ensureDefaultChannel();

  // Endpoint to get all jobs/videos
  app.get('/api/v1/jobs', async (req, reply) => {
    // In a real app, this should be in a dedicated service/repository file.
    const videos = await prisma.video.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Map the DB model to the frontend's expected 'Job' type.
    const jobs = videos.map((v: any) => ({
      id: v.sourceId, // Using sourceId as the job ID for the frontend
      url: v.platform === 'youtube' || v.platform === 'auto'
        ? `https://youtube.com/watch?v=${v.sourceId}`
        : v.sourceId, // Fallback to sourceId for other platforms
      title: v.title || 'Untitled',
      platform: v.platform === 'auto' ? 'youtube' : v.platform,
      status: mapStatus(v.status),
      percentage: v.status === 'COMPLETED' ? 100 : 0,
      downloadedSize: v.status === 'COMPLETED' ? Number(v.size || 0) : 0,
      totalSize: Number(v.size || 0),
      speed: 0,
      eta: 0,
      format: 'mp4', // This should ideally be stored in the DB
      author: 'Unknown', // This should be stored in the DB
      publishDate: v.publishedAt?.toISOString().split('T')[0],
    }));

    return jobs;
  });

  app.post('/api/v1/channels/:platform/:handle/sync', async (req, reply) => {
    const params = z.object({ platform: z.string(), handle: z.string() }).parse(req.params);
    const body = z.object({ since: z.string().optional(), max: z.number().optional(), force: z.boolean().optional(), options: z.any().optional() }).parse(req.body);
    const items = await discovery.listChannelItems(params.platform, params.handle, body.since);
    let enq = 0;
    for (const it of items) {
      const job = discovery.toJob(it, body.options ?? {});
      const ok = await queue.enqueue(job);
      if (ok) enq++;
    }
    return { accepted: true, discovered: items.length, enqueued: enq };
  });

  app.post('/api/v1/jobs/download', async (req) => {
    const body = z.object({ url: z.string().trim().min(1), options: z.any().optional() }).parse(req.body);
    const job = discovery.singleUrlToJob(body.url.trim(), body.options ?? {});

    // Create video record immediately with PENDING status
    // Use job_id as temporary sourceId (will be updated when metadata is fetched)
    await prisma.video.create({
      data: {
        platform: job.platform,
        sourceId: job.job_id, // Temporary, will be updated to real source_id later
        lastJobId: job.job_id,
        title: 'Fetching metadata...',
        status: 'PENDING',
        channelId: defaultChannelId!,
      },
    });

    await queue.enqueue(job);
    return { accepted: true, job_id: job.job_id };
  });

  // Endpoint to cancel a job
  app.post('/api/v1/jobs/:job_id/cancel', async (req, reply) => {
    const params = z.object({ job_id: z.string() }).parse(req.params);

    await queue.publishCancelCommand(params.job_id);

    return { accepted: true, job_id: params.job_id };
  });

  // Endpoint to download a video file
  app.get('/api/v1/videos/:source_id/download', async (req, reply) => {
    const params = z.object({ source_id: z.string() }).parse(req.params);

    // Find the video in the database
    const video = await prisma.video.findFirst({
      where: { sourceId: params.source_id },
    });

    if (!video || video.status !== 'COMPLETED' || !video.bucket || !video.key) {
      return reply.code(404).send({ error: 'Video not found or not ready for download' });
    }

    try {
      // Fetch the video from S3/MinIO
      const command = new GetObjectCommand({
        Bucket: video.bucket,
        Key: video.key,
      });

      const response = await s3Client.send(command);

      if (!response.Body) {
        return reply.code(500).send({ error: 'Failed to retrieve video file' });
      }

      // Set headers for file download
      reply.header('Content-Type', response.ContentType || 'video/mp4');
      reply.header('Content-Length', response.ContentLength || 0);
      reply.header('Content-Disposition', `attachment; filename="${params.source_id}.mp4"`);

      // Stream the file to the response
      return reply.send(response.Body);
    } catch (error) {
      console.error('Error downloading video:', error);
      return reply.code(500).send({ error: 'Failed to download video' });
    }
  });
}