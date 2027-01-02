"""Đóng gói Build Output v3 từ đúng một lượt Vite cho mỗi đích."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(path, value):
    path.write_text(json.dumps(value, sort_keys=True) + "\n", encoding="utf8", newline="\n")


def build(env):
    target = env["TARGET"]
    origins = {key: env[key.upper() + "_CDN"] for key in ("staging", "production")}
    if len(set(origins.values())) != 2 or any(
        not re.fullmatch(r"https://(?:[a-z0-9-]+\.)+[a-z]{2,}", origin)
        for origin in origins.values()
    ):
        raise ValueError("Cần hai origin HTTPS CDN riêng")
    origin = origins[target]
    api = "https://api" + ("-staging" if target == "staging" else "") + ".vonguyenanhkiet.id.vn/api"
    run, attempt = int(env["GITHUB_RUN_ID"]), int(env["GITHUB_RUN_ATTEMPT"])
    sha = env["GITHUB_SHA"]
    if not re.fullmatch("[a-f0-9]{40}", sha):
        raise ValueError("SHA không hợp lệ")
    base = f"{origin}/{sha}-{run}-{attempt}/"
    root = Path("prebuilt")
    output = root / "output"
    output.mkdir(parents=True)
    subprocess.run([shutil.which("npm"), "run", "build"], check=True,
                   env={**env, "VITE_API_BASE_URL": api, "RELEASE_ASSET_BASE": base})
    static = output / "static"
    shutil.copytree("dist", static)
    if base not in (static / "index.html").read_text(encoding="utf8"):
        raise ValueError("HTML không trỏ đúng CDN")
    config = json.loads(Path("vercel.json").read_text(encoding="utf8"))
    headers = {h["key"]: h["value"] for h in config["headers"][0]["headers"]}
    csp = headers["Content-Security-Policy"].replace(" blob: https:;", " blob:;")
    for directive in ("script-src", "style-src", "font-src", "img-src"):
        csp = csp.replace(directive + " ", directive + " " + origin + " ")
    headers["Content-Security-Policy"] = re.sub(
        r"connect-src 'self' https://api\.\S+ https://api-staging\.\S+ ",
        "connect-src 'self' " + api[:-4] + " ", csp)
    write(output / "config.json", {"version": 3, "routes": [
        {"src": "/(.*)", "headers": headers, "continue": True},
        {"handle": "filesystem"},
        {"src": "/(.*)", "dest": config["rewrites"][0]["destination"]},
    ]})
    manifest = root / "manifest.json"
    write(manifest, {p.relative_to(root).as_posix(): digest(p)
                     for p in output.rglob("*") if p.is_file()})
    write(root / "provenance.json", dict(repo=env["GITHUB_REPOSITORY"], run_id=run,
          attempt=attempt, ref=env["GITHUB_REF"], sha=sha, target=target,
          manifest_sha256=digest(manifest), base=base, api=api))


if __name__ == "__main__":
    build(os.environ)
