# HYBRID DOWNLOADER – Node Control Plane + Python Workers

Kiến trúc lai: **Node (NestJS/Fastify)** điều phối job + API + UI, **Python (yt-dlp + ffmpeg + asyncio)** thi hành tải. Giao tiếp qua **Redis Streams** (hoặc RabbitMQ/SQS).

## Hướng dẫn chạy nhanh (dev)

1. Cài `yt-dlp`, `ffmpeg` cục bộ (nếu không dùng Docker).
2. Điền `.env` từ `.env.example` (S3, Redis, Postgres).
3. `docker compose up -d --build`.
4. Gọi thử: `POST http://localhost:8080/api/v1/channels/youtube/@RickAstley/sync`.
5. Theo dõi log `worker` để thấy job kéo video → upload MinIO (mở console `http://localhost:9001`).
