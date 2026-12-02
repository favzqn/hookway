#!/usr/bin/env python3
"""Test receiver: verifies X-Hookway-Signature (HMAC-SHA256) and logs requests."""
import hashlib
import hmac
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

SECRET = os.environ.get("RECEIVER_SECRET", "whsec_smoke_secret").encode()


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length)
        sig = self.headers.get("X-Hookway-Signature", "")
        expected = "sha256=" + hmac.new(SECRET, body, hashlib.sha256).hexdigest()
        ok = hmac.compare_digest(sig, expected)
        event = self.headers.get("X-Hookway-Event", "?")
        attempt = self.headers.get("X-Hookway-Attempt", "?")
        print(f"RECEIVED event={event} attempt={attempt} sig_ok={ok} body={body[:200]!r}", flush=True)
        if not ok:
            self.send_response(401)
            self.end_headers()
            self.wfile.write(b"bad signature")
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps({"ok": True}).encode())

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 9999
    print(f"receiver on :{port}", flush=True)
    HTTPServer(("127.0.0.1", port), Handler).serve_forever()
