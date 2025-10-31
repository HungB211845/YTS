FROM python:3.12-slim
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY pyproject.toml .
RUN pip install --no-cache-dir -U pip && pip install --no-cache-dir .
COPY worker ./worker
CMD ["python", "-m", "worker.run_worker"]