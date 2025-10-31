import os
REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')
STREAM_PENDING = 'downloads:pending'
STREAM_RESULTS = 'downloads:results'
GROUP = 'cg:workers'
CONSUMER = os.getenv('HOSTNAME', 'worker-1')
BUCKET = os.getenv('S3_BUCKET', 'videos')
WORKER_CONCURRENCY = os.getenv('WORKER_CONCURRENCY', '4')
S3_ENDPOINT = os.getenv('S3_ENDPOINT')
S3_REGION = os.getenv('S3_REGION', 'us-east-1')
S3_ACCESS_KEY = os.getenv('S3_ACCESS_KEY')
S3_SECRET_KEY = os.getenv('S3_SECRET_KEY')