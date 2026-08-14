# Local Video Downloader

This is an opt-in, local-only CLI tool designed to bypass Vercel serverless limitations for downloading recommended YouTube videos directly to your machine. 

Since Vercel serverless functions restrict long-running processes and have payload limits, we provide this CLI for power users to download their generated "Visual Lore" recommendations locally for offline viewing.

## Requirements
- Python 3.8+
- `yt-dlp` (Install via `pip install yt-dlp`)

## Usage

```bash
python download.py <youtube_url> [output_dir]
```

Example:
```bash
python download.py "https://www.youtube.com/watch?v=dQw4w9WgXcQ" ./offline-videos
```
