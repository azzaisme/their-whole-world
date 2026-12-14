from pathlib import Path
from zipfile import ZIP_DEFLATED,ZipFile,ZipInfo
root = Path(__file__).resolve().parents[1]
with ZipFile(root/'their-whole-world-itch.zip','w') as pack:
    pack.writestr(ZipInfo('index.html'),(root/'index.html').read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
