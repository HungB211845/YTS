import asyncio
from pathlib import Path
import json
import hashlib
from yt_dlp import YoutubeDL

def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda: f.read(1024*1024), b''):
            h.update(chunk)
    return h.hexdigest()

def get_info(url: str, outdir: Path, format_str: str | None = None) -> dict:
    """
    Fetches video metadata using yt-dlp library without downloading.
    This is a synchronous function, intended to be run in an executor.
    """
    ydl_opts = {
        'format': format_str or 'bestvideo+bestaudio/best',
        'merge_output_format': 'mp4',
        'noplaylist': True,
        'quiet': True,
        'outtmpl': str(outdir / '%(id)s.%(ext)s'),
    }
    with YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)
        # The final filename is determined by yt-dlp before download.
        if '_filename' in info:
             final_path = info['_filename']
        elif 'requested_downloads' in info and info['requested_downloads']:
             final_path = info['requested_downloads'][0]['filepath']
        else:
             final_path = ydl.prepare_filename(info)
        info['_final_filepath'] = final_path
    return info

async def download_subprocess(url: str, outdir: Path, format_str: str | None = None) -> asyncio.subprocess.Process:
    """
    Starts a yt-dlp download as a subprocess.
    """
    format_arg = format_str or 'bestvideo+bestaudio/best'
    output_template = str(outdir / '%(id)s.%(ext)s')

    args = [
        'yt-dlp',
        url,
        '--format', format_arg,
        '--merge-output-format', 'mp4',
        '--no-playlist',
        '--quiet',
        '--progress',
        '-o', output_template,
    ]

    process = await asyncio.create_subprocess_exec(
        *args,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE
    )
    return process