from pathlib import Path as P
import base64,subprocess
subprocess.run(['node_modules/.bin/esbuild','game.js','--bundle','--minify','--outfile=bundle.js'],check=True)
font=next(P('node_modules/@fontsource/cormorant-garamond/files').glob('*-latin-500-normal.woff2'))
s=P('shell.html').read_text().replace('FONT',base64.b64encode(font.read_bytes()).decode()).replace('CODE',P('bundle.js').read_text().replace('TITLE_WEBP',base64.b64encode(P('title.webp').read_bytes()).decode()))
P('../index.html').write_text(s+'<!--'+P('node_modules/cannon-es/LICENSE').read_text()+P('node_modules/three/LICENSE').read_text()+P('node_modules/@fontsource/cormorant-garamond/LICENSE').read_text()+'-->')
