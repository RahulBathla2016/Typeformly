import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from .config import settings
from .errors import AppError


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class RateLimiter:
    """Simple in-memory sliding window limiter (per process). Use Redis in production."""

    def __init__(self, limit: int, window_seconds: int):
        self.limit, self.window = limit, window_seconds
        self._hits: dict[str, deque] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def __call__(self, request: Request) -> None:
        if not settings.rate_limit_enabled:
            return
        key = f"{client_ip(request)}:{request.url.path}"
        now = time.monotonic()
        with self._lock:
            q = self._hits[key]
            while q and now - q[0] > self.window:
                q.popleft()
            if len(q) >= self.limit:
                raise AppError("rate_limited", "Too many requests. Please slow down.", 429)
            q.append(now)


submit_limiter = RateLimiter(limit=10, window_seconds=60)
