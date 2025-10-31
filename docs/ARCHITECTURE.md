Mục tiêu: mô tả thành phần, boundary, quyết định kỹ thuật.

1. Thành phần: Control-plane (Nest/Fastify), Worker (Python), Redis Streams, Postgres, S3/MinIO, Prometheus/Grafana.
2. Quyết định: Redis Streams vì cần consumer group + re-delivery; chọn yt-dlp do extractor phủ rộng; tách control/worker để thay runtime không ảnh hưởng UI.
3. Bảo toàn dữ liệu: S3 versioning bật; checksum sha256; DB transaction khi commit metadata.