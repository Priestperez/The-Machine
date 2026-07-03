import json
import os
from pathlib import Path

reports_dir = r'c:\Users\uchen\OneDrive\Desktop\The-Machine\reports'
formatted_count = 0
failed_files = []

for json_file in Path(reports_dir).glob('*.json'):
    if json_file.stat().st_size == 0:
        print(f"Skipping empty file: {json_file.name}")
        continue
    
    data = None
    encodings_to_try = ['utf-8', 'utf-8-sig', 'utf-16', 'utf-16-le', 'utf-16-be']
    
    for encoding in encodings_to_try:
        try:
            with open(json_file, 'r', encoding=encoding) as f:
                data = json.load(f)
            break
        except (json.JSONDecodeError, UnicodeDecodeError):
            continue
    
    if data is not None:
        try:
            with open(json_file, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=2)
            print(f"✓ Formatted: {json_file.name}")
            formatted_count += 1
        except Exception as e:
            print(f"✗ Error writing {json_file.name}: {e}")
            failed_files.append(json_file.name)
    else:
        print(f"✗ Invalid JSON: {json_file.name}")
        failed_files.append(json_file.name)

print(f"\n{formatted_count} files formatted successfully")
if failed_files:
    print(f"Failed: {', '.join(failed_files)}")
