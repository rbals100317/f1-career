"""Import the ten APEX SHIFT masters in a *new*, headless Blender process.

From v12/src
  python tools/blender12.py --check ../models12
  blender -b --factory-startup --python-exit-code 1 -P tools/blender12.py -- ../models12 ../blend12

Do not run this script inside an interactive editing session. Use only your own
trusted, unchanged models.json and masters. No Blender add-on is bundled.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys

MODELS = ('MCL60', 'SF-23', 'RB19', 'W14', 'FW45', 'AMR23', 'VF-23', 'AT04', 'A523', 'C43')


def expect(condition, filename):
    if not condition:
        raise ValueError(f"Unexpected AS12 master, panels or manifest — {filename}")


def audit(root: Path):
    listing = json.loads((root / "models.json").read_text(encoding="utf-8"))
    tasks = []
    for team, name in enumerate(MODELS):
        master = root / f"{name}-MASTER.glb"
        ident = [o for o in listing if o["name"] == master.name]
        expect(len(ident) == 1, master)
        raw = master.read_bytes()
        expect(len(raw) == ident[0]["bytes"], master)
        expect(hashlib.sha256(raw).hexdigest() == ident[0]["sha256"], master)
        magic, version, size, count, kind = struct.unpack_from("<4sIII4s", raw)
        expect((magic, version, size, kind) == (b"glTF", 2, len(raw), b"JSON"), master)
        doc = json.loads(raw[20:20+count])
        meta = doc["extras"]
        expect((meta["team"], meta["binding"], meta["level"]) == (team, "AS12.1", -1), master)
        expect(len(doc["meshes"]) == ident[0]["parts"] > 0, master)
        uv = {f"TEXCOORD_{j}" for j in range(4)}
        for mesh in doc["meshes"]:
            expect(mesh["primitives"], master)
            for prim in mesh["primitives"]:
                expect(uv <= set(prim["attributes"]), master)
        panel = root / "edits" / f"{name}.json"
        text = panel.read_text(encoding="utf-8")
        net = json.loads(text)
        expect(net["format"] == "AS12.SURFACE.1" and net["model"] == name, panel)
        expect(len(net["exterior"]["pod"]) > 2 and net["unit"] == "mm", panel)
        tasks.append((master, name, text, meta, len(doc["meshes"])))
        print("Verified", name, len(doc["meshes"]), "parts", len(raw), "bytes")
    return tasks


def bake(tasks, dest: Path):
    import bpy
    if not bpy.app.background or "--" not in sys.argv or "--factory-startup" not in sys.argv:
        raise RuntimeError("Use a new process with -b --factory-startup and --")
    dest.mkdir(exist_ok=False, parents=True)
    for master, name, text, meta, count in tasks:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        result = bpy.ops.import_scene.gltf(filepath=str(master))
        if "FINISHED" not in result:
            raise RuntimeError(f"glTF import failed on {name}")
        scene = bpy.context.scene
        scene.name = f"{name} • R{meta['round']:02d}"
        scene.unit_settings.system = "METRIC"
        meshes = [o for o in scene.objects if o.type == "MESH"]
        expect(len(meshes) == count, master)
        for obj in meshes:
            expect(len(obj.data.uv_layers) >= 4, f"{name} / {obj.name}")
            obj["AS12_source"] = master.name
            obj["AS12_binding"] = meta["binding"]
        bpy.data.texts.new(f"{name}.json").write(text)
        scene["AS12_round"] = int(meta["round"])
        scene["AS12_UV"] = "Keep UV 0..3 as imported. Never weld or normalize control data."
        target = dest / f"{name}.blend"
        if target.exists():
            raise FileExistsError(target)
        result = bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
        if "FINISHED" not in result or target.stat().st_size < 1000:
            raise RuntimeError(f"Blender save failed on {name}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", nargs="?", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else None)
    if not args.check and not args.destination:
        parser.error("Specify a new output folder or use --check for inspection only.")
    tasks = audit(args.source.resolve())
    if not args.check:
        bake(tasks, args.destination.resolve())


if __name__ == "__main__":
    main()

