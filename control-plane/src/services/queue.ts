import { Redis } from 'ioredis';
const redis = new Redis(process.env.REDIS_URL!);

const STREAM_PENDING = 'downloads:pending';
const STREAM_RESULTS = 'downloads:results';
const COMMANDS_CHANNEL = 'job-commands';

export const queue = {
  async enqueue(job: any) {
    const data = JSON.stringify(job);
    await redis.xadd(STREAM_PENDING, '*', 'data', data);
    return true;
  },

  async readResults(count = 10) {
    const res = await redis.xread('COUNT', count, 'BLOCK', 0, 'STREAMS', STREAM_RESULTS, '$');
    return res;
  },

  async publishCancelCommand(jobId: string) {
    const payload = {
      command: 'cancel',
      job_id: jobId,
    };
    await redis.publish(COMMANDS_CHANNEL, JSON.stringify(payload));
    console.log(`Published cancel command for job_id: ${jobId}`);
    return true;
  }
};