import json
import urllib.request
import os

steps = [361, 364, 367, 370, 373, 376]
names = ['landing', 'auth', 'chat', 'focus', 'mindmap', 'settings']
base = 'C:/Users/Shade/.gemini/antigravity-ide/brain/498cc890-a671-43db-be96-a213ec1b4f0e/.system_generated/steps'

for step, name in zip(steps, names):
    try:
        with open(f"{base}/{step}/output.txt", "r") as f:
            data = json.load(f)
        
        screens = data.get("outputComponents", [])[0].get("design", {}).get("screens", [])
        if not screens:
            print(f"No screens found in {name}")
            continue
            
        html_code = screens[0].get("htmlCode")
        if not html_code:
            print(f"No htmlCode found in {name}")
            continue
            
        url = html_code.get("downloadUrl")
        if url:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req) as response:
                html_content = response.read().decode('utf-8')
            with open(f"{name}_stitch.html", "w", encoding='utf-8') as out:
                out.write(html_content)
            print(f"Downloaded {name} HTML.")
        else:
            print(f"No download URL for {name}")
    except Exception as e:
        print(f"Error processing {name}: {e}")
