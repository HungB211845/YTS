import { Redis } from 'ioredis';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const redis = new Redis(process.env.REDIS_URL!);

const STREAM_RESULTS = 'downloads:results';
const GROUP_NAME = 'cg:control-plane';
const CONSUMER_NAME = `consumer:${process.pid}`;

async function ensureGroup() {
    try {
        await redis.xgroup('CREATE', STREAM_RESULTS, GROUP_NAME, '$', 'MKSTREAM');
        console.log(`Created consumer group "${GROUP_NAME}" for stream "${STREAM_RESULTS}".`);
    } catch (error: any) {
        if (error.message.includes('BUSYGROUP')) {
            console.log(`Consumer group "${GROUP_NAME}" already exists.`);
        } else {
            console.error('Error creating consumer group:', error);
            process.exit(1);
        }
    }
}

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

async function processMessage(message: any) {
    const [id, fields] = message;
    const data = JSON.parse(fields[1]); // Assumes 'data' is the field name

    console.log(`Processing result for job: ${data.job_id}, status: ${data.status}`);

    try {
        const updateData: any = {
            status: data.status,
            lastJobId: data.job_id,
        };

        if (data.status === 'COMPLETED' && data.file) {
            updateData.bucket = data.file.bucket;
            updateData.key = data.file.key;
            updateData.etag = data.file.etag;
            updateData.checksum = data.file.checksum;
            updateData.size = data.file.size;
            updateData.durationSec = data.file.duration;
        }

        if (data.meta) {
            updateData.title = data.meta.title;
            updateData.publishedAt = data.meta.upload_date ? new Date(data.meta.upload_date) : null;
        }

        // Update sourceId if we now have the real one (not the temp job_id)
        if (data.source_id && data.source_id !== data.job_id) {
            updateData.sourceId = data.source_id;
        }

        // Try to find existing video by job_id first (for intermediate statuses)
        let existingVideo = await prisma.video.findFirst({
            where: { lastJobId: data.job_id }
        });

        // If we have source_id and haven't found by job_id, try by source_id
        if (!existingVideo && data.source_id) {
            existingVideo = await prisma.video.findUnique({
                where: {
                    platform_sourceId: {
                        platform: data.platform,
                        sourceId: data.source_id,
                    }
                }
            });
        }

        if (existingVideo) {
            // Update existing record
            await prisma.video.update({
                where: { id: existingVideo.id },
                data: updateData,
            });
        } else {
            // Create new record (shouldn't happen if job submission creates it, but safety net)
            await prisma.video.create({
                data: {
                    platform: data.platform,
                    sourceId: data.source_id || data.job_id,
                    lastJobId: data.job_id,
                    title: data.meta?.title || 'Downloading...',
                    publishedAt: data.meta?.upload_date ? new Date(data.meta.upload_date) : null,
                    status: data.status,
                    bucket: data.file?.bucket,
                    key: data.file?.key,
                    etag: data.file?.etag,
                    checksum: data.file?.checksum,
                    size: data.file?.size,
                    durationSec: data.file?.duration,
                    channelId: defaultChannelId!,
                },
            });
        }

        console.log(`Upserted job ${data.job_id} (source: ${data.source_id}) to status ${data.status}`);
        await redis.xack(STREAM_RESULTS, GROUP_NAME, id);

    } catch (error) {
        console.error(`Failed to process message ${id} for job ${data.job_id}:`, error);
    }
}

export async function startResultProcessor() {
    await ensureGroup();
    await ensureDefaultChannel();
    console.log('Result processor started. Waiting for messages...');

    while (true) {
        try {
            const response: any = await redis.xreadgroup(
                'GROUP', GROUP_NAME, CONSUMER_NAME,
                'COUNT', 1,
                'BLOCK', 0,
                'STREAMS', STREAM_RESULTS, '>'
            );

            if (response) {
                const [stream, messages] = response[0];
                if (messages && messages.length > 0) {
                    await processMessage(messages[0]);
                }
            }
        } catch (error) {
            console.error('Error reading from result stream:', error);
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}