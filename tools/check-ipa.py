import plistlib
import re
import sys
from pathlib import Path
from zipfile import ZipFile


root = Path(__file__).resolve().parent.parent
with ZipFile(sys.argv[1]) as ipa:
    files = set(ipa.namelist())
    app_info = [file for file in files if re.fullmatch(r"Payload/[^/]+\.app/Info.plist", file)]
    assert len(app_info) == 1, "Expected one signed app"
    info = plistlib.loads(ipa.read(app_info[0]))
    assert info["CFBundleIdentifier"] == "online.masarsa.app"
    assert info["CFBundleShortVersionString"] == "1.0.7"
    assert info["CFBundleVersion"] == "49"
    entry = [file for file in files if file.endswith("/flutter_assets/assets/release-web/index.html")]
    assert len(entry) == 1, "Public page not packaged"
    page = ipa.read(entry[0]).decode("utf-8")
    assert "جهّز اجتماعي" in page and "MasarsaMeetingPrep" in page
    assert "MasarsaPlus" in page and "preview-plan" not in page
    assert all(f"online.masarsa.app.plus.{period}" in page for period in ("monthly", "annual"))
    assert "127.0.0.1" not in page and "meeting-prep/translate" not in page
    prefix = entry[0].rsplit("/", 1)[0] + "/"
    bundled_assets = {file.removeprefix(prefix) for file in files if file.startswith(prefix) and not file.endswith("/")}
    expected = {str(file.relative_to(root / "assets/release-web")).replace("\\", "/") for file in (root / "assets/release-web").rglob("*") if file.is_file()}
    assert bundled_assets == expected and len(expected) == 49, "Unexpected training assets"
    for file in expected:
        assert ipa.read(prefix + file) == (root / "assets/release-web" / file).read_bytes(), file
    assert all(file.startswith(prefix) for file in files if file.lower().endswith((".html", ".mp3")))
print("Signed MASARSA 1.0.7 (49) contains StoreKit Plus, Meeting Prep and 48 MP3s.")
