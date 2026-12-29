"""Verify that a standalone, preview-only Android APK is safe to distribute as a demo."""
from pathlib import Path
from zipfile import ZipFile
import sys
import xml.etree.ElementTree as ET

ANDROID = "{http://schemas.android.com/apk/res/android}"
PACKAGE = "uz.zarfood24.app.premiumpreview"


def verify(apk: Path, manifest: Path) -> None:
    root = ET.parse(manifest).getroot()
    if root.get("package") != PACKAGE:
        raise ValueError("APK does not have the isolated customer premium preview package ID")
    app = root.find("application")
    if app is None or app.get(ANDROID + "debuggable", "false").lower() != "false":
        raise ValueError("Expected a non-debuggable release application")
    updates = [
        item.get(ANDROID + "value")
        for item in app.findall("meta-data")
        if item.get(ANDROID + "name") == "expo.modules.updates.ENABLED"
    ]
    if updates != ["false"]:
        raise ValueError("Expo OTA updates must be disabled in the preview APK")
    with ZipFile(apk) as archive:
        names = archive.namelist()
        if "assets/index.android.bundle" not in names:
            raise ValueError("APK has no embedded JS/Hermes bundle; it may require Metro")
        if archive.getinfo("assets/index.android.bundle").file_size < 1024:
            raise ValueError("APK embedded bundle is unexpectedly small")
        for abi in ("arm64-v8a", "armeabi-v7a"):
            if not any(name.startswith(f"lib/{abi}/") and name.endswith(".so") for name in names):
                raise ValueError(f"APK lacks required Android phone architecture: {abi}")
    print(f"Verified preview APK: {apk.name} ({apk.stat().st_size / (1024 * 1024):.1f} MiB)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: verify-restaurant-preview-apk.py APK DECODED_MANIFEST")
    verify(Path(sys.argv[1]), Path(sys.argv[2]))
