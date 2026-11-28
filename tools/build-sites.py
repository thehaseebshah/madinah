"""Assemble the existing buildless app for ChatGPT Sites."""
from pathlib import Path
import shutil
import hashlib
import re
root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
shutil.copy2(root / 'index.html', out / 'index.html')
for name in ('css', 'js', 'assets', 'audio'):
    shutil.copytree(root / name, out / name, dirs_exist_ok=True)
# A repeat visit must load the new code/styles even if the browser cached the
# previous release. Media filenames stay stable because those assets are unchanged.
html = (out / 'index.html').read_text()
def version(match):
    path = match.group(2)
    digest = hashlib.sha256((out / path).read_bytes()).hexdigest()[:12]
    return match.group(1) + path + '?v=' + digest + '"'
html = re.sub(r'((?:src|href)=")((?:js|css)/[^"?]+)"', version, html)
(out / 'index.html').write_text(html)
for name in ('index.html', 'js/vendor/three.min.js', 'js/core/photo.js', 'audio/narration/en/hira.mp3', 'audio/narration/ar/hira.mp3'):
    assert (out / name).is_file(), name
print('Static output assembled with code, textures, HDR skies, scanned models and bilingual recordings.')
