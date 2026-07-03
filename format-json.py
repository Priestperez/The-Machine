import json
import sys

try:
    # Try to read with utf-8-sig (handles BOM)
    file_path = r'c:\Users\uchen\OneDrive\Desktop\The-Machine\reports\cap-contracts-analysis-new.json'
    
    with open(file_path, 'r', encoding='utf-8-sig') as f:
        content = f.read()
        print(f"File length: {len(content)}")
        print(f"First 100 chars: {content[:100]}")
        data = json.loads(content)
        print("Successfully parsed JSON")
        
        # Write formatted version
        with open(file_path, 'w', encoding='utf-8') as out:
            json.dump(data, out, indent=2)
        print("Successfully formatted and saved")
except Exception as e:
    print(f"Error: {type(e).__name__}: {e}")
    sys.exit(1)
