"""Ejecuta la revisión de sintaxis y los recorridos de usuario en un servidor local efímero."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main():
    for script in sorted(ROOT.glob("*.js")):
        subprocess.run(["node", "--check", str(script)], check=True)
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        env = dict(os.environ, BASE_URL=f"http://127.0.0.1:{server.server_port}/")
        env.pop("FILE", None)
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            for test in ("smoke.py", "reserva_nocturna.py"):
                subprocess.run(
                    [sys.executable, str(ROOT / "tests" / test)],
                    check=True,
                    env=env,
                    cwd=ROOT,
                )
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
