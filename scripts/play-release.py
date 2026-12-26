#!/usr/bin/env python3
"""LumaLink Open Beta release script via Google Play Developer API (gcloud ADC).

Usage:
  python3 scripts/play-release.py --quota=movimo-app                # Dry-run: upload + validate, then discard edit
  python3 scripts/play-release.py --quota=movimo-app --commit       # Live: upload to Open Beta (track=beta) + commit
  python3 scripts/play-release.py --quota=movimo-app --track=beta --status=draft --commit

Prerequisites (one-time):
  gcloud auth application-default login \
    --scopes=https://www.googleapis.com/auth/androidpublisher,https://www.googleapis.com/auth/cloud-platform
"""
import json
import os
import ssl
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PKG = "app.onderwijstools.lumalink"
RELEASE_NAME = "3.1.1"
AAB = ROOT / "dist" / "LumaLink-v3.1.1-playstore.aab"
LISTING_FILE = ROOT / "docs" / "play" / "vermelding.json"

API = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}"
UPLOAD = f"https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PKG}"

TRACK = "beta"  # Open Beta track in Google Play
STATUS = "completed"
QUOTA = os.environ.get("QUOTA_PROJECT") or "movimo-app"
COMMIT = False
UPDATE_LISTINGS = True

for arg in sys.argv[1:]:
    if arg == "--commit":
        COMMIT = True
    elif arg == "--skip-listings":
        UPDATE_LISTINGS = False
    elif arg.startswith("--quota="):
        QUOTA = arg.split("=", 1)[1]
    elif arg.startswith("--track="):
        TRACK = arg.split("=", 1)[1]
    elif arg.startswith("--status="):
        STATUS = arg.split("=", 1)[1]

if not AAB.exists():
    sys.exit(f"✗ AAB not found: {AAB}\n  Run release build first.")

LISTINGS = json.loads(LISTING_FILE.read_text(encoding="utf-8"))
for lang_key, entry in LISTINGS.items():
    assert len(entry["title"]) <= 30, f"{lang_key} title > 30 chars"
    assert len(entry["shortDescription"]) <= 80, f"{lang_key} shortDescription > 80 chars"
    assert len(entry["fullDescription"]) <= 4000, f"{lang_key} fullDescription > 4000 chars"
    assert len(entry["notes"]) <= 500, f"{lang_key} notes > 500 chars"

try:
    TOKEN = subprocess.run(
        ["gcloud", "auth", "application-default", "print-access-token"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
except subprocess.CalledProcessError as err:
    sys.exit(
        "✗ gcloud ADC access token unavailable. Run once:\n"
        "  gcloud auth application-default login "
        "--scopes=https://www.googleapis.com/auth/androidpublisher,https://www.googleapis.com/auth/cloud-platform\n"
        f"\nDetails: {err.stderr.strip()}"
    )

SSL_CTX = None
try:
    import certifi
    SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except Exception:
    SSL_CTX = ssl.create_default_context()


def call(method, url, body=None, data=None, ctype="application/json", allow_error=False):
    headers = {"Authorization": f"Bearer {TOKEN}"}
    if QUOTA:
        headers["x-goog-user-project"] = QUOTA
    if body is not None:
        data = json.dumps(body).encode("utf-8")
    if data is not None:
        headers["Content-Type"] = ctype
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, context=SSL_CTX) as resp:
            raw = resp.read()
            return (200, json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        msg = e.read().decode("utf-8", errors="replace")
        if allow_error:
            return (e.code, msg)
        sys.exit(f"✗ {method} {url.split(PKG)[-1]} -> HTTP {e.code}\n{msg[:1200]}")


def pick_lang(code):
    return "en" if code.startswith("en") else code


print(f"→ Opening Google Play edit for {PKG} (track={TRACK}, quota={QUOTA})...")
_, edit_obj = call("POST", f"{API}/edits", data=b"")
edit_id = edit_obj["id"]
print(f"✓ Edit opened: {edit_id}")

if UPDATE_LISTINGS:
    _, existing = call("GET", f"{API}/edits/{edit_id}/listings")
    existing_langs = {item["language"] for item in existing.get("listings", [])}
    target_langs = existing_langs or {"nl-NL", "en-US", "de-DE", "fr-FR"}
    for code in sorted(target_langs):
        entry = LISTINGS.get(pick_lang(code))
        if not entry:
            continue
        call(
            "PUT",
            f"{API}/edits/{edit_id}/listings/{code}",
            {
                "language": code,
                "title": entry["title"],
                "shortDescription": entry["shortDescription"],
                "fullDescription": entry["fullDescription"],
            },
        )
        print(f"✓ Store listing updated ({code}): {entry['title']}")

    icon_file = ROOT / "docs" / "play" / "icoon-512.png"
    feature_file = ROOT / "docs" / "play" / "feature-1024x500.png"
    for code in sorted(target_langs):
        if icon_file.exists():
            call(
                "POST",
                f"{UPLOAD}/edits/{edit_id}/listings/{code}/icon?uploadType=media",
                data=icon_file.read_bytes(),
                ctype="image/png",
                allow_error=True,
            )
        if feature_file.exists():
            call(
                "POST",
                f"{UPLOAD}/edits/{edit_id}/listings/{code}/featureGraphic?uploadType=media",
                data=feature_file.read_bytes(),
                ctype="image/png",
                allow_error=True,
            )
    print("✓ Play Store icon & feature graphic synced")

print(f"→ Uploading AAB ({AAB.name}, {AAB.stat().st_size / 1_048_576:.2f} MB)...")
_, bundle_obj = call(
    "POST",
    f"{UPLOAD}/edits/{edit_id}/bundles?uploadType=media",
    data=AAB.read_bytes(),
    ctype="application/octet-stream",
)
version_code = bundle_obj["versionCode"]
print(f"✓ AAB uploaded: versionCode={version_code}")

release_notes = [
    {"language": code, "text": LISTINGS[pick_lang(code)]["notes"]}
    for code in ("nl-NL", "en-US", "de-DE", "fr-FR")
]

def assign_track(release_status):
    payload = {
        "track": TRACK,
        "releases": [
            {
                "name": f"{RELEASE_NAME} ({version_code})",
                "versionCodes": [str(version_code)],
                "status": release_status,
                "releaseNotes": release_notes,
            }
        ],
    }
    return call("PUT", f"{API}/edits/{edit_id}/tracks/{TRACK}", payload, allow_error=True)

code_res, body_res = assign_track(STATUS)
if code_res != 200 and STATUS == "completed" and "draft" in str(body_res).lower():
    print("⚠ App requires draft release for initial publish — retrying with status='draft'...")
    STATUS = "draft"
    code_res, body_res = assign_track(STATUS)

if code_res != 200:
    sys.exit(f"✗ Track assignment failed ({TRACK}, status={STATUS}) -> HTTP {code_res}\n{str(body_res)[:1200]}")

print(f"✓ Assigned versionCode {version_code} to track '{TRACK}' (status='{STATUS}')")

call("POST", f"{API}/edits/{edit_id}:validate", data=b"")
print("✓ Edit validated by Google Play")

if COMMIT:
    call("POST", f"{API}/edits/{edit_id}:commit", data=b"")
    print(f"✓ Committed! LumaLink {RELEASE_NAME} (code {version_code}) is now live/submitted on Open Beta ({TRACK}).")
else:
    call("DELETE", f"{API}/edits/{edit_id}")
    print("· Dry-run complete (edit discarded). Re-run with --commit to publish.")
