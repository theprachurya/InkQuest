import sys
import os
import subprocess

def download_video(url: str, output_dir: str = "."):
    print(f"Downloading video from {url} to {output_dir}...")
    try:
        # Use yt-dlp to download the video
        subprocess.run(["yt-dlp", "-f", "best", "-o", f"{output_dir}/%(title)s.%(ext)s", url], check=True)
        print("Download complete!")
    except FileNotFoundError:
        print("Error: yt-dlp is not installed or not in PATH.")
        print("Please install it using: pip install yt-dlp")
    except subprocess.CalledProcessError as e:
        print(f"Download failed: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python download.py <youtube_url> [output_directory]")
        sys.exit(1)
        
    url = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 else "downloads"
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        
    download_video(url, output_dir)
