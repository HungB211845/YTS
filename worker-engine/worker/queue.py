import asyncio, json
from redis import asyncio as aioredis
from .config import REDIS_URL, STREAM_PENDING, GROUP, CONSUMER

async def ensure_group(r):
    try:
        await r.xgroup_create(STREAM_PENDING, GROUP, id='$', mkstream=True)
    except Exception:
        pass

async def read_job(r):
    res = await r.xreadgroup(GROUP, CONSUMER, streams={STREAM_PENDING: '>'}, count=1, block=5000)
    if not res:
        return None
    stream, messages = res[0]
    msg_id, fields = messages[0]
    data = json.loads(fields[b'data'].decode())
    return (msg_id.decode(), data)

async def ack(r, msg_id):
    await r.xack(STREAM_PENDING, GROUP, msg_id)