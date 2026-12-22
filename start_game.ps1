$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$launcher = Get-Command python.exe -ErrorAction SilentlyContinue
if (-not $launcher) { $launcher = Get-Command py.exe -ErrorAction SilentlyContinue }
if (-not $launcher) { throw 'Install Python 3 and add it to PATH.' }
$server = @"
import http.server, os, webbrowser
class GameHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

class GameServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = False

def bind(port):
    return GameServer(('127.0.0.1', port), GameHandler)

try:
    server = bind(8765)
except OSError:
    server = bind(0)
with server:
    url = 'http://127.0.0.1:%d/index.html' % server.server_port
    print('Linea Rhythm -', url, flush=True)
    print('Press Ctrl+C to stop.', flush=True)
    if not os.getenv('LINEA_NO_BROWSER'):
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
"@
& $launcher.Source -B -X utf8 -c $server
if ($LASTEXITCODE -ne 0) { throw 'Please check your Python 3 installation.' }
