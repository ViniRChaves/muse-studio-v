#!/usr/bin/env python3
"""Late-reply recovery listener for the Muse Studio bridge (BUG-001).

When the musegadget CLI reports that the reply stream failed AFTER the
message was sent, the answer may still arrive in the Muse session a
little later. This helper re-subscribes to that ONE existing session
through the local musegadget service socket -- the same official local
interface the CLI itself uses ({"op": "subscribe_chat", ...}) -- and
waits, inside a bounded window, for the assistant's message. It NEVER
sends anything to Muse; it only listens.

Protocol (one JSON object per line on stdout):
  {"type": "ready"}                        subscription is open
  {"type": "reply", "text": "...", "via": "message.assistant"|"delta"}
  {"type": "stream-error", "error": "..."} subscription ended/failed
  {"type": "timeout"}                      window expired, no reply seen
Exit codes: 0 reply, 2 stream error, 3 timeout, 4 connect/usage error.
Association: the bridge runs at most one task per session, so an
assistant message completing on this session inside the window belongs
to the interrupted turn. Nothing here resends the user's message.
"""
import argparse
import json
import os
import socket
import sys
import time

MAX_TEXT = 256 * 1024
TEXT_KEYS = ("text", "content", "display_text", "transcript")
TERMINAL = ("completed", "failed", "errored", "cancelled", "canceled")


def emit(obj):
    sys.stdout.write(json.dumps(obj) + "\n")
    sys.stdout.flush()


def payload_text(payload):
    if not isinstance(payload, dict):
        return ""
    for key in TEXT_KEYS:
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--session-id", required=True)
    ap.add_argument("--seconds", type=float, default=180.0)
    ap.add_argument("--socket", default=os.environ.get("MUSEGADGET_SOCKET") or "/run/musegadget/musegadget.sock")
    args = ap.parse_args()
    deadline = time.monotonic() + max(1.0, args.seconds)
    try:
        sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        sock.settimeout(max(1.0, deadline - time.monotonic()))
        sock.connect(args.socket)
    except OSError as exc:
        emit({"type": "stream-error", "error": "connect: %s" % exc})
        return 4
    try:
        sock.sendall(json.dumps({"op": "subscribe_chat", "session_id": args.session_id}).encode() + b"\n")
        buf = b""
        delta_text = ""
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                emit({"type": "timeout"})
                return 3
            sock.settimeout(remaining)
            try:
                chunk = sock.recv(65536)
            except socket.timeout:
                emit({"type": "timeout"})
                return 3
            except OSError as exc:
                emit({"type": "stream-error", "error": "recv: %s" % exc})
                return 2
            if not chunk:
                emit({"type": "stream-error", "error": "service closed the subscription"})
                return 2
            buf += chunk
            while b"\n" in buf:
                line, buf = buf.split(b"\n", 1)
                line = line.strip()
                if not line:
                    continue
                try:
                    record = json.loads(line.decode("utf-8", "replace"))
                except ValueError:
                    continue
                rtype = record.get("type")
                if rtype == "ready":
                    emit({"type": "ready"})
                elif rtype == "error":
                    emit({"type": "stream-error", "error": str(record.get("error") or "subscription error")})
                    return 2
                elif rtype == "chat_event":
                    event = record.get("event") or {}
                    name = event.get("event")
                    payload = event.get("payload") if isinstance(event.get("payload"), dict) else {}
                    if name == "message.assistant":
                        text = payload_text(payload)
                        if text:
                            emit({"type": "reply", "text": text[:MAX_TEXT], "via": "message.assistant"})
                            return 0
                    elif name == "delta.text_append":
                        piece = payload_text(payload)
                        if piece and len(delta_text) < MAX_TEXT:
                            delta_text += piece
                    elif name == "delta.message_done":
                        text = payload_text(payload)
                        if text:
                            emit({"type": "reply", "text": text[:MAX_TEXT], "via": "delta"})
                            return 0
                    elif name in ("task.status", "agent.status"):
                        status = str(payload.get("status") or payload.get("state") or "")
                        if status in TERMINAL and delta_text.strip():
                            emit({"type": "reply", "text": delta_text[:MAX_TEXT], "via": "delta"})
                            return 0
    finally:
        try:
            sock.close()
        except OSError:
            pass


if __name__ == "__main__":
    sys.exit(main())
