#!/usr/bin/env python3
"""Universal Video Downloader backend (merged and hardened edition).

Features merged from server.py and server (1).py:
- Proof-of-work challenge and signed short-lived tokens
- yt-dlp extraction across its supported extractor catalogue + custom public Threads extractor
- Optional Netscape cookies.txt
- Cached extraction metadata/direct URLs
- Range/resume-aware CDN proxy streaming
- /api/tags compatibility endpoint

Install: pip install -U yt-dlp curl-cffi
Run:     python universal_downloader_server.py
"""
from __future__ import annotations

import hashlib
import hmac
import ipaddress
import json
import os
import re
import secrets
import socket
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlparse

HOST = os.environ.get("DOWNLOADER_HOST", "127.0.0.1")
PORT = int(os.environ.get("DOWNLOADER_PORT") or os.environ.get("PORT", "8766"))
ALLOWED_ORIGINS = {
    origin.strip().rstrip("/")
    for origin in os.environ.get("DOWNLOADER_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
}
SECRET = os.environ.get("DOWNLOADER_SECRET") or secrets.token_hex(32)
POW_DIFFICULTY_BITS = int(os.environ.get("POW_DIFFICULTY_BITS", "19"))
CHALLENGE_TTL = 120
TOKEN_TTL = 600
RATE_LIMIT = 30
RATE_WINDOW = 60
INFO_CACHE_TTL = int(os.environ.get("INFO_CACHE_TTL", "300"))  # signed CDN URLs may expire early
MAX_BODY_BYTES = 64 * 1024
MAX_URL_LENGTH = 4096
CHUNK_SIZE = 64 * 1024

HERE = os.path.dirname(os.path.abspath(__file__))
COOKIES_FILE = os.path.join(HERE, "cookies.txt")

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

PLATFORMS = {
    "facebook": ("facebook.com", "fb.watch"),
    "instagram": ("instagram.com", "instagr.am"),
    "youtube": ("youtube.com", "youtu.be"),
    "reddit": ("reddit.com", "redd.it"),
    "threads": ("threads.net", "threads.com"),
    "snapchat": ("snapchat.com",),
}

lock = threading.RLock()
challenges: dict[str, float] = {}
rate: dict[tuple[str, str], tuple[float, int]] = {}
info_cache: dict[str, dict] = {}


def detect_platform(url: str) -> str | None:
    try:
        host = (urlparse(url).hostname or "").lower().rstrip(".")
        if host.startswith("www."):
            host = host[4:]
        if host.startswith("m."):
            host = host[2:]
    except Exception:
        return None
    for name, hosts in PLATFORMS.items():
        if any(host == h or host.endswith("." + h) for h in hosts):
            return name
    return None


def validate_public_url(url: str, *, require_supported: bool = False) -> str:
    """Reject non-web, credentialed, local and non-supported input URLs."""
    if not isinstance(url, str) or len(url) > MAX_URL_LENGTH:
        raise ValueError("URL missing or too long")
    p = urlparse(url.strip())
    if p.scheme not in ("http", "https") or not p.hostname:
        raise ValueError("Valid HTTP/HTTPS URL daalo")
    if p.username or p.password:
        raise ValueError("URL me username/password allowed nahi hai")
    host = p.hostname.lower().rstrip(".")
    if host == "localhost" or host.endswith(".localhost") or host.endswith(".local"):
        raise ValueError("Local/private URL allowed nahi hai")
    try:
        addresses = {ipaddress.ip_address(host)}
    except ValueError:
        try:
            addresses = {ipaddress.ip_address(item[4][0]) for item in
                         socket.getaddrinfo(host, None, type=socket.SOCK_STREAM)}
        except socket.gaierror:
            raise ValueError("URL hostname resolve nahi hua")
    if not addresses or any(not a.is_global for a in addresses):
        raise ValueError("Private, loopback ya reserved network URL allowed nahi hai")
    # The six named platforms are detected for special handling/metadata only.
    # All other URLs are passed to yt-dlp, which supports its full extractor catalogue.
    if require_supported and not detect_platform(url):
        raise ValueError("Unsupported platform")
    return url.strip()


def new_challenge() -> dict:
    seed = secrets.token_hex(32)
    now = time.time()
    with lock:
        for old in [s for s, exp in challenges.items() if exp < now]:
            challenges.pop(old, None)
        challenges[seed] = now + CHALLENGE_TTL
    return {"seed": seed, "difficulty": POW_DIFFICULTY_BITS,
            "algorithm": "sha256-leading-zero-bits"}


def check_pow(seed: str, nonce: str) -> bool:
    with lock:
        exp = challenges.get(seed)
        if not exp or exp < time.time():
            challenges.pop(seed, None)
            return False
    digest = hashlib.sha256(f"{seed}{nonce}".encode()).digest()
    bits_needed = POW_DIFFICULTY_BITS
    ok = False
    for byte in digest:
        if bits_needed <= 0:
            ok = True
            break
        if byte == 0:
            bits_needed -= 8
        else:
            ok = (8 - byte.bit_length()) >= bits_needed
            break
    if ok:
        with lock:
            challenges.pop(seed, None)
    return ok


def issue_token() -> str:
    exp = int(time.time()) + TOKEN_TTL
    sig = hmac.new(SECRET.encode(), f"ok:{exp}".encode(), hashlib.sha256).hexdigest()[:32]
    return f"{exp}:{sig}"


def verify_token(token: str) -> bool:
    try:
        exp_s, sig = token.split(":", 1)
        exp = int(exp_s)
        if exp < time.time():
            return False
        expected = hmac.new(SECRET.encode(), f"ok:{exp}".encode(), hashlib.sha256).hexdigest()[:32]
        return hmac.compare_digest(sig, expected)
    except (ValueError, TypeError):
        return False


def ydl_opts(extra: dict | None = None) -> dict:
    opts = {"quiet": True, "no_warnings": True, "noplaylist": True,
            "socket_timeout": 25, "retries": 2, "fragment_retries": 2}
    if os.path.isfile(COOKIES_FILE):
        opts["cookiefile"] = COOKIES_FILE
    if extra:
        opts.update(extra)
    return opts


def formats_from_ydl_info(info: dict, limit: int = 14) -> list[dict]:
    result = []
    for f in info.get("formats") or []:
        direct = f.get("url")
        if not direct or (f.get("vcodec") == "none" and f.get("acodec") == "none"):
            continue
        if f.get("protocol") not in ("http", "https"):
            continue
        result.append({
            "format_id": str(f.get("format_id") or "best"),
            "ext": f.get("ext") or "mp4", "height": f.get("height"),
            "fps": f.get("fps"), "filesize": f.get("filesize") or f.get("filesize_approx"),
            "vcodec": f.get("vcodec"), "acodec": f.get("acodec"),
            "format_note": f.get("format_note") or "", "url": direct,
            "http_headers": f.get("http_headers") or info.get("http_headers") or {},
        })
    if not result and info.get("url"):
        result.append({"format_id": "best", "ext": info.get("ext") or "mp4",
                       "height": info.get("height"), "fps": None, "filesize": None,
                       "vcodec": info.get("vcodec"), "acodec": info.get("acodec"),
                       "format_note": "", "url": info["url"],
                       "http_headers": info.get("http_headers") or {}})
    result.sort(key=lambda x: (x.get("height") or 0, x.get("filesize") or 0), reverse=True)
    return result[:limit]


def extract_ytdlp(url: str) -> dict:
    import yt_dlp
    with yt_dlp.YoutubeDL(ydl_opts()) as ydl:
        info = ydl.extract_info(url, download=False)
    return {"platform": detect_platform(url) or "other",
            "title": info.get("title") or "video",
            "uploader": info.get("uploader") or info.get("channel") or "",
            "duration": info.get("duration"), "thumbnail": info.get("thumbnail"),
            "view_count": info.get("view_count"),
            "tags": info.get("tags") or info.get("keywords") or [],
            "formats": formats_from_ydl_info(info)}


def _fetch_text(url: str, timeout: int = 25) -> tuple[str, str]:
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9"})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return response.read(5 * 1024 * 1024).decode("utf-8", "ignore"), response.geturl()


def extract_threads(url: str) -> dict:
    """Extract public Threads video post URLs from the public embed page."""
    try:
        _, final_url = _fetch_text(url)
    except Exception as exc:
        raise RuntimeError(f"Threads page fetch fail: {exc}") from exc
    post_match = re.search(r"/post/([A-Za-z0-9_-]+)", final_url)
    if not post_match:
        raise RuntimeError("Threads post URL pehchana nahi gaya; /post/... link use karo")
    embed_url = final_url.split("?", 1)[0].rstrip("/") + "/embed"
    try:
        html, _ = _fetch_text(embed_url)
    except Exception as exc:
        raise RuntimeError(f"Threads embed fetch fail: {exc}") from exc
    html = html.replace("\\/", "/").replace("\\u0026", "&").replace("&amp;", "&")
    formats, seen = [], set()
    for block in re.finditer(r'"video_versions":\[(.*?)\]', html, re.S):
        pattern = r'\{[^{}]*?"width":(\d+)[^{}]*?"height":(\d+)[^{}]*?"url":"(https?://[^" ]+?\.mp4[^" ]*)"'
        for match in re.finditer(pattern, block.group(1), re.S):
            width, height, direct = int(match.group(1)), int(match.group(2)), match.group(3)
            if direct in seen:
                continue
            seen.add(direct)
            formats.append({"format_id": f"{height}p", "ext": "mp4", "height": height,
                            "fps": None, "filesize": None, "vcodec": "avc", "acodec": "aac",
                            "format_note": f"{width}x{height}", "url": direct, "http_headers": {"User-Agent": UA}})
    if not formats:
        for match in re.finditer(r'"playable_url":"(https?://[^" ]+?\.mp4[^" ]*)"', html):
            direct = match.group(1)
            if direct not in seen:
                seen.add(direct)
                formats.append({"format_id": "sd", "ext": "mp4", "height": None,
                                "fps": None, "filesize": None, "vcodec": "avc", "acodec": "aac",
                                "format_note": "video", "url": direct, "http_headers": {"User-Agent": UA}})
    if not formats:
        raise RuntimeError("Public Threads post me video nahi mili; private/login-only posts supported nahi hain")
    formats.sort(key=lambda x: x.get("height") or 0, reverse=True)
    user_match = re.search(r"threads\.(?:com|net)/@([A-Za-z0-9_.]+)/", final_url)
    username = user_match.group(1) if user_match else ""
    thumb_match = re.search(r'"preview_url":"(https?://[^" ]+?\.jpg[^" ]*)"', html)
    return {"platform": "threads", "title": f"Threads by @{username}" if username else f"Threads post {post_match.group(1)}",
            "uploader": username, "duration": None,
            "thumbnail": thumb_match.group(1) if thumb_match else None,
            "formats": formats[:8]}


def extract_info(url: str) -> dict:
    platform = detect_platform(url)
    if platform == "threads":
        return extract_threads(url)
    return extract_ytdlp(url)


def cache_info(url: str, info: dict) -> None:
    now = time.time()
    with lock:
        for key in [k for k, v in info_cache.items() if v["exp"] < now]:
            info_cache.pop(key, None)
        info_cache[url] = {"info": info, "exp": now + INFO_CACHE_TTL}


def get_cached_format(url: str, format_id: str):
    with lock:
        cached = info_cache.get(url)
        if not cached or cached["exp"] < time.time():
            info_cache.pop(url, None)
            return None
        for fmt in cached["info"].get("formats", []):
            if str(fmt.get("format_id") or "") == str(format_id or ""):
                return fmt, cached["info"].get("title") or "video"
    return None


def safe_filename(title: str, ext: str) -> str:
    cleaned = "".join(c if c.isalnum() or c in "-_ " else "_" for c in title).strip(" .")[:100]
    return f"{cleaned or 'video'}.{re.sub(r'[^a-zA-Z0-9]', '', ext or 'mp4') or 'mp4'}"


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "UniversalDownloader/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("[server] " + (fmt % args) + "\n")

    def _rate_ok(self, bucket: str = "general", limit: int = RATE_LIMIT) -> bool:
        ip = self.client_address[0]
        key = (ip, bucket)
        now = time.time()
        with lock:
            win, count = rate.get(key, (now, 0))
            if now - win >= RATE_WINDOW:
                win, count = now, 0
            count += 1
            rate[key] = (win, count)
            return count <= limit

    def _json(self, obj: dict, status: int = 200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _cors_headers(self):
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header(
                "Access-Control-Expose-Headers",
                "Accept-Ranges, Content-Disposition, Content-Length, Content-Range",
            )
            self.send_header("Vary", "Origin")

    def _body_json(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 0 or length > MAX_BODY_BYTES:
                return {}
            value = json.loads(self.rfile.read(length) or b"{}")
            return value if isinstance(value, dict) else {}
        except (ValueError, json.JSONDecodeError):
            return {}

    def _serve_file(self, filename: str, content_type: str):
        path = os.path.join(HERE, filename)
        try:
            with open(path, "rb") as stream:
                data = stream.read()
        except OSError:
            return self._json({"error": "not found"}, 404)
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/healthz":
            return self._json({"ok": True})
        if path in ("/", "/index.html"):
            return self._serve_file("index.html", "text/html; charset=utf-8")
        if path in ("/sites.html", "/tools.html"):
            page = "sites.html" if os.path.isfile(os.path.join(HERE, "sites.html")) else "tools.html"
            return self._serve_file(page, "text/html; charset=utf-8")
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if path == "/api/challenge":
            if not self._rate_ok("challenge", 30):
                return self._json({"error": "Rate limit — thoda ruk ke try karo"}, 429)
            return self._json(new_challenge())
        if path == "/api/download":
            if not self._rate_ok("download", 12):
                return self._json({"error": "Download rate limit — thoda ruk ke try karo"}, 429)
            query = parse_qs(urlparse(self.path).query)
            url = query.get("url", [""])[0]
            format_id = query.get("format_id", [""])[0]
            token = query.get("token", [""])[0]
            if not verify_token(token):
                return self._json({"error": "Invalid/expired token — pehle captcha solve karo"}, 403)
            try:
                url = validate_public_url(url)
            except ValueError as exc:
                return self._json({"error": str(exc)}, 400)
            found = get_cached_format(url, format_id)
            if not found:
                try:
                    info = extract_info(url)
                    cache_info(url, info)
                    found = get_cached_format(url, format_id)
                except Exception as exc:
                    return self._json({"error": f"Extract fail: {exc}"}, 502)
            if not found:
                return self._json({"error": "Format nahi mila — video info dobara load karo"}, 404)
            fmt, title = found
            direct = fmt["url"]
            headers = {"User-Agent": UA, "Referer": url}
            for key, value in (fmt.get("http_headers") or {}).items():
                if isinstance(key, str) and isinstance(value, str) and key.lower() not in ("host", "content-length", "connection"):
                    headers[key] = value
            headers["Referer"] = url
            range_header = self.headers.get("Range")
            if range_header:
                headers["Range"] = range_header
            request = urllib.request.Request(direct, headers=headers)
            try:
                upstream = urllib.request.urlopen(request, timeout=40)
            except urllib.error.HTTPError as exc:
                if exc.code in (401, 403, 404, 410):
                    with lock:
                        info_cache.pop(url, None)
                return self._json({"error": f"CDN fetch fail ({exc.code}); video info dobara load karke try karo"}, 502)
            except Exception as exc:
                return self._json({"error": f"CDN fetch fail: {exc}"}, 502)
            self.send_response(upstream.getcode() or 200)
            self.send_header("Content-Type", upstream.headers.get("Content-Type", "video/mp4"))
            for header in ("Content-Length", "Content-Range", "Accept-Ranges"):
                value = upstream.headers.get(header)
                if value:
                    self.send_header(header, value)
            filename = safe_filename(title, fmt.get("ext"))
            fallback = filename.encode("ascii", "ignore").decode("ascii") or "video.mp4"
            self.send_header(
                "Content-Disposition",
                f'attachment; filename="{fallback}"; filename*=UTF-8\'\'{quote(filename)}',
            )
            self.send_header("X-Content-Type-Options", "nosniff")
            self._cors_headers()
            self.end_headers()
            try:
                while True:
                    chunk = upstream.read(CHUNK_SIZE)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass
            finally:
                upstream.close()
            return
        return self._json({"error": "not found"}, 404)

    def do_POST(self):
        path = urlparse(self.path).path
        if not self._rate_ok("post", 30):
            return self._json({"error": "Rate limit — thoda ruk ke try karo"}, 429)
        body = self._body_json()
        if path in ("/api/challenge",):  # legacy frontend compatibility
            return self._json(new_challenge())
        if path == "/api/redeem":
            seed = str(body.get("seed", ""))
            nonce = str(body.get("nonce", ""))
            with lock:
                exists = seed in challenges
            if not exists:
                return self._json({"error": "Challenge expired — page refresh karo"}, 400)
            if not check_pow(seed, nonce):
                return self._json({"error": "PoW invalid"}, 400)
            return self._json({"success": True, "token": issue_token()})
        if path == "/api/info":
            token = str(body.get("token", ""))
            if not verify_token(token):
                return self._json({"error": "Captcha token invalid/expired — dobara solve karo"}, 403)
            try:
                url = validate_public_url(str(body.get("url", "")).strip())
                info = extract_info(url)
                cache_info(url, info)
                safe = {k: v for k, v in info.items() if k != "formats"}
                safe["formats"] = [{k: v for k, v in fmt.items() if k not in ("url", "http_headers")}
                                   for fmt in info.get("formats", [])]
                return self._json(safe)
            except ValueError as exc:
                return self._json({"error": str(exc)}, 400)
            except Exception as exc:
                message = str(exc)
                if "Sign in to confirm" in message or "not a bot" in message:
                    message += " — YouTube access ke liye cookies.txt try karo."
                elif "403" in message or "Blocked" in message:
                    message += " — platform ne server IP block kiya ho sakta hai."
                return self._json({"error": f"Video extract nahi ho payi: {message}"}, 502)
        if path == "/api/tags":
            # Legacy endpoint retained; still protected by per-IP POST rate limiting.
            try:
                url = validate_public_url(str(body.get("url", "")).strip())
                info = extract_info(url)
                tags = info.get("tags") or []
                if isinstance(tags, str):
                    tags = [item.strip() for item in tags.split(",") if item.strip()]
                return self._json({"title": info.get("title") or "", "views": info.get("view_count") or "—",
                                   "tags": [str(tag) for tag in tags][:60]})
            except Exception as exc:
                return self._json({"error": f"Tags extract nahi hue: {exc}"}, 502)
        return self._json({"error": "not found"}, 404)

    def do_OPTIONS(self):
        origin = self.headers.get("Origin")
        if origin not in ALLOWED_ORIGINS:
            self.send_response(403)
            self.send_header("Vary", "Origin")
            self.end_headers()
            return

        self.send_response(204)
        self._cors_headers()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Range")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()


def main():
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    print(f"Universal Downloader running at http://{HOST}:{PORT}")
    print("Platforms: Facebook · Instagram · YouTube · Reddit · Threads · Snapchat")
    print(f"Info cache TTL: {INFO_CACHE_TTL}s | PoW difficulty: {POW_DIFFICULTY_BITS} bits")
    if os.path.isfile(COOKIES_FILE):
        print("cookies.txt found — login-required public content may work where permitted")
    print("Use only content you own or are authorized to download.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
