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
    assert info["CFBundleShortVersionString"] == "1.0.5"
    assert info["CFBundleVersion"] == "47"
    entry = [file for file in files if file.endswith("/flutter_assets/assets/release-web/index.html")]
    assert len(entry) == 1, "Public page not packaged"
    prefix = entry[0].rsplit("/", 1)[0] + "/"
    bundled_assets = {file.removeprefix(prefix) for file in files if file.startswith(prefix) and not file.endswith("/")}
    expected = {str(file.relative_to(root / "assets/release-web")).replace("\\", "/") for file in (root / "assets/release-web").rglob("*") if file.is_file()}
    assert bundled_assets == expected and len(expected) == 49, "Unexpected training assets"
    for file in expected:
        assert ipa.read(prefix + file) == (root / "assets/release-web" / file).read_bytes(), file
    assert all(file.startswith(prefix) for file in files if file.lower().endswith((".html", ".mp3")))
print("Signed MASARSA 1.0.5 (47) contains the audited public training page and 48 MP3s.")
