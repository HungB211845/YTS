import asyncio, json, time, signal, os, shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from redis import asyncio as aioredis
from concurrent.futures import ThreadPoolExecutor

from .queue import ensure_group, read_job, ack
from .config import REDIS_URL, STREAM_RESULTS, GROUP, BUCKET, WORKER_CONCURRENCY
from .downloader.core import get_info, download_subprocess, sha256_file
from .storage import upload_file

# Shared state to track running download subprocesses
RUNNING_PROCESSES = {}
COMMANDS_CHANNEL = "job-commands"

async def publish_result(redis_client, result):
    """Publishes a job result to the results stream."""
    await redis_client.xadd(STREAM_RESULTS, {'data': json.dumps(result)})
    print(f"Published result for job {result.get('job_id')}: {result.get('status')}")

async def command_listener(redis_client):
    """Listens to the commands channel and acts on them."""
    pubsub = redis_client.pubsub()
    await pubsub.subscribe(COMMANDS_CHANNEL)
    print(f"Subscribed to Redis Pub/Sub channel: {COMMANDS_CHANNEL}")
    while True:
        try:
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message is None:
                continue

            message_data = json.loads(message['data'])
            command = message_data.get('command')
            job_id = message_data.get('job_id')

            if command == 'cancel' and job_id:
                print(f"Received cancel command for job_id: {job_id}")
                process_to_cancel = RUNNING_PROCESSES.get(job_id)
                if process_to_cancel:
                    print(f"Terminating process for job_id: {job_id}")
                    process_to_cancel.terminate()
                else:
                    print(f"No running process found for job_id: {job_id}")
        except Exception as e:
            print(f"Error in command_listener: {e}")
            await asyncio.sleep(1)


async def handle_job(executor, r, msg_id, job):
    t0 = time.time()
    loop = asyncio.get_running_loop()
    job_id = job.get('job_id')
    process = None
    
    try:
        with TemporaryDirectory() as td:
            temp_dir = Path(td)

            # 1. Get Info first
            info = await loop.run_in_executor(
                executor, get_info, job['url'], temp_dir, job.get('options', {}).get('format')
            )
            final_filepath = Path(info['_final_filepath'])

            # Publish metadata fetched status
            await publish_result(r, {
                'job_id': job_id,
                'status': 'DOWNLOADING',
                'platform': job.get('platform'),
                'source_id': job.get('source_id') or info.get('id'),
                'meta': { 'title': info.get('title'), 'author': (info.get('uploader') or info.get('channel')), 'upload_date': info.get('upload_date') }
            })

            # 2. Start download subprocess
            process = await download_subprocess(job['url'], temp_dir, job.get('options', {}).get('format'))
            RUNNING_PROCESSES[job_id] = process
            print(f"Started download process for job {job_id} with PID {process.pid}")

            # 3. Wait for process to finish
            return_code = await process.wait()
            
            if return_code == 0:
                print(f"Download completed successfully for job {job_id}")

                # Publish processing status
                await publish_result(r, {
                    'job_id': job_id,
                    'status': 'PROCESSING',
                    'platform': job.get('platform'),
                    'source_id': job.get('source_id') or info.get('id'),
                })

                # 4. Post-processing (checksum, upload)
                checksum = await loop.run_in_executor(executor, sha256_file, final_filepath)
                key = (job.get('storage', {}).get('prefix') or '') + final_filepath.name
                meta = await loop.run_in_executor(executor, upload_file, BUCKET, key, final_filepath)

                # 5. Copy to local folder if configured
                local_path = os.getenv('LOCAL_DOWNLOAD_PATH')
                if local_path:
                    try:
                        # Create directory structure: /downloads/platform/
                        platform = job.get('platform', 'misc')
                        local_dir = Path(local_path) / platform
                        local_dir.mkdir(parents=True, exist_ok=True)

                        # Copy the file
                        local_file = local_dir / final_filepath.name
                        await loop.run_in_executor(executor, shutil.copy2, final_filepath, local_file)
                        print(f"Copied video to local folder: {local_file}")
                    except Exception as e:
                        print(f"Warning: Failed to copy to local folder: {e}")

                result = {
                    'job_id': job_id,
                    'status': 'COMPLETED',
                    'platform': job.get('platform'),
                    'source_id': job.get('source_id') or info.get('id'),
                    'file': { 'bucket': BUCKET, 'key': key, 'size': meta['size'], 'checksum': f'sha256:{checksum}', 'etag': meta['etag'], 'content_type': meta['content_type'] },
                    'meta': { 'title': info.get('title'), 'author': (info.get('uploader') or info.get('channel')) },
                    'timings': { 'start': int(t0*1000), 'download_ms': int((time.time()-t0)*1000) }
                }
            elif return_code == -signal.SIGTERM:
                 print(f"Job {job_id} was cancelled.")
                 result = { 'job_id': job_id, 'status': 'CANCELLED' }
            else:
                stderr = (await process.stderr.read()).decode()
                raise RuntimeError(f"Download failed with exit code {return_code}. Stderr: {stderr.strip()}")

    except Exception as e:
        import traceback
        print(f"Job {job_id} failed with error: {e}")
        traceback.print_exc()
        result = { 'job_id': job_id, 'status': 'FAILED', 'error': str(e) }
    finally:
        # Ensure process is removed from tracking
        if job_id in RUNNING_PROCESSES:
            del RUNNING_PROCESSES[job_id]

    await publish_result(r, result)
    await ack(r, msg_id)

async def main():
    concurrency = int(WORKER_CONCURRENCY or 4)
    executor = ThreadPoolExecutor(max_workers=concurrency)
    
    # Use separate redis clients for pubsub and regular commands
    redis_cmd_client = aioredis.from_url(REDIS_URL)
    redis_pubsub_client = aioredis.from_url(REDIS_URL)

    await ensure_group(redis_cmd_client)
    
    # Start the command listener as a background task
    listener_task = asyncio.create_task(command_listener(redis_pubsub_client))
    
    print(f"Worker started with concurrency: {concurrency}")
    tasks = set()

    while True:
        if len(tasks) < concurrency:
            item = await read_job(redis_cmd_client)
            if item:
                msg_id, job = item
                print(f"Worker got job: {job.get('job_id')} for URL: {job.get('url')}")
                task = asyncio.create_task(handle_job(executor, redis_cmd_client, msg_id, job))
                tasks.add(task)
                task.add_done_callback(tasks.discard)
            else:
                await asyncio.sleep(1)
        else:
            _, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            
        await asyncio.sleep(0.1)

if __name__ == '__main__':
    asyncio.run(main())