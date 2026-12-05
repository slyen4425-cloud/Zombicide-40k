#!/usr/bin/env python3
"""Build a standalone candidate; never write to the source tree or Genesis Pages."""
from pathlib import Path
import json
import re
import shutil
import sys
import tempfile
import zipfile
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
sha = sys.argv[2]
assert re.fullmatch(r"[a-f0-9]{40}", sha)
assert not out.exists(), "Use a fresh output directory"
out.mkdir(parents=True)
# Preserve the legacy root assets exactly as the existing Pages publisher does.
with tempfile.TemporaryDirectory() as tmp:
    with zipfile.ZipFile(root / "Z40K_GITHUB_PAGES_READY.zip") as archive:
        archive.extractall(tmp)
    base = Path(tmp)
    for name in ("assets", "icons", "Icon"):
        if (base / name).is_dir():
            shutil.copytree(base / name, out / name, dirs_exist_ok=True)
    for audio in base.glob("sound_*.mp3"):
        shutil.copy2(audio, out / audio.name)
for name in ("assets", "Icon"):
    shutil.copytree(root / name, out / name, dirs_exist_ok=True)
for audio in root.glob("sound_*.mp3"):
    shutil.copy2(audio, out / audio.name)
(out / "icons").mkdir(exist_ok=True)
for size in (192, 512):
    shutil.copy2(root / f"icon-{size}.png", out / "icons" / f"icon-{size}.png")
# One author-approved source. Derive only icon sizes, never alter the source.
logo_source = root / "Icon" / "zombimaker-official.png"
for media in ("zombimaker-official.png", "zombimaker-background.webp", "zombimaker-40k.webp"):
    asset = root / "Icon" / media
    assert asset.is_file(), f"Missing approved homepage media: {media}"
    with Image.open(asset) as im:
        im.verify()
    assert asset.stat().st_size <= 4 * 1024**2, media
with Image.open(logo_source) as original:
    original.load()
    logo = ImageOps.exif_transpose(original).convert("RGBA")
    assert logo.width == logo.height and logo.width >= 512, "Expected square approved logo"
    assert logo.getchannel("A").getextrema()[0] == 0, "Official logo must retain transparency"
    for filename, size, inset in (
        ("zombimaker-192.png", 192, 0.05),
        ("zombimaker-512.png", 512, 0.05),
        ("zombimaker-maskable-512.png", 512, 0.23),
    ):
        icon = Image.new("RGBA", (size, size), (18, 24, 21, 255) if "maskable" in filename else (0, 0, 0, 0))
        max_side = round(size * (1 - 2 * inset))
        scaled = ImageOps.contain(logo, (max_side, max_side), Image.Resampling.LANCZOS)
        icon.alpha_composite(scaled, ((size-scaled.width)//2, (size-scaled.height)//2))
        (icon.convert("RGB") if "maskable" in filename else icon).save(out / "Icon" / filename, optimize=True)
# Preserve legacy source icons, but give delivered compatibility aliases the new branding.
for size in (192, 512):
    for folder in ("Icon", "icons"):
        shutil.copy2(out / "Icon" / f"zombimaker-{size}.png", out / folder / f"icon-{size}.png")
for name in ("manifest.webmanifest", "service-worker.js"):
    shutil.copy2(root / name, out / name)
# The existing preview owns the ordered auxiliary script list. Reuse it,
# rather than maintaining a second list of runtime owners.
html = (root / "index.html").read_text(encoding="utf-8")
# Move real logo above existing multiplayer entry, only in Survie homepage.
old_logo = "Icon/Embl%C3%A8me%20post-apocalyptique%20ZombiMaker.png"
assert html.count(old_logo) == 2
html = html.replace(old_logo, "Icon/zombimaker-official.png")
a = html.index('<div id="gensFamilyHome"')
b = html.index('<div id="gensGameHome"', a)
family = html[a:b]
match = re.search(r'<div class="gensWelcomeLogoWrap zombifanmakerLogoWrap">.*?</div>', family)
assert match
logo_markup = match.group()
family = family[:match.start()] + family[match.end():]
pos = family.index('</div>', family.index('class="homeTop"'))
family = family[:pos] + logo_markup + family[pos:]
html = html[:a] + family + html[b:]
assert html.count('</head>') == 1
html = html.replace('</head>', '<link rel="stylesheet" href="assets/gensrpg/shell/zombimaker-home.css">\n</head>')
preview = (root / "preview.html").read_text(encoding="utf-8")
block = preview.split("const tags=[", 1)[1].split("];", 1)[0]
tags = re.findall(r"'(<script src=\"[^\"\n]+\"><\\/script>)'", block)
assert len(tags) >= 30, "Canonical preview graph missing"
tags = [tag.replace(r"<\/script>", "</script>") for tag in tags]
for tag in tags:
    src = re.search(r'src="([^"]+)"', tag).group(1).split("?")[0]
    assert (out / src).is_file(), src
for tag in tags[-2:]:
    html = html.replace(tag + "\n", "").replace(tag, "")
missing = [tag for tag in tags if tag not in html]
assert html.count("</body>") == 1
html = html.replace("</body>", "\n".join(missing) + "\n</body>")
# Reuse the production root reconciliation before the existing storage owner.
marker = '<script src="assets/gensrpg/core/storage-v1.js"></script>'
repair = '<script src="assets/gensrpg/core/dungeon-profile-auto-repair-v1.js?v=20261025"></script>'
assert html.count(marker) == 1
assert (out / "assets/gensrpg/core/dungeon-profile-auto-repair-v1.js").is_file()
if repair not in html:
    html = html.replace(marker, repair + "\n" + marker, 1)
release = "zombifanmaker-release-" + sha[:12]
html, n = re.subn(r'(<meta name="z40k-app-version" content=")[^"]+(">)', lambda m:m[1]+release+m[2], html)
assert n == 1
html, n = re.subn(r'(const Z40K_APP_VERSION = ")[^"]+(";)', lambda m:m[1]+release+m[2], html)
assert n == 1
(out / "index.html").write_text(html, encoding="utf-8")
sw = (out / "service-worker.js").read_text(encoding="utf-8")
assert sw.count('const CACHE_NAME = "zombifanmaker-cache-1";') == 1
sw = sw.replace('const CACHE_NAME = "zombifanmaker-cache-1";', f'const CACHE_NAME = "{release.replace("-release-", "-cache-release-")}";')
(out / "service-worker.js").write_text(sw, encoding="utf-8")
manifest = json.loads((out / "manifest.webmanifest").read_text())
assert manifest["name"] == "ZombifanMaker"
for icon in manifest["icons"]:
    assert (out / icon["src"]).is_file(), icon["src"]
size = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
assert size <= 900 * 1024**2, f"Size budget exceeded: {size}"
(out / "ZOMBIFANMAKER-README.txt").write_text("ZombifanMaker — candidate standalone\nSource: "+sha+"\nServe this directory over HTTPS on a dedicated origin, or localhost for PC tests. Export existing saves before migration. No Genesis Pages deployment.\n", encoding="utf-8")
print("Standalone candidate:", sha, size, "bytes")
