#!/usr/bin/env python3
"""Generate the browser's passive-tree index and in-game tooltips from a public POTC player-pack JSON.

Usage: python3 tools/generate-tree-index.py player-pack-HASH.json tree-data.js
Obtain the file from the public game's /assets/ directory. This tool accepts only
a standalone content pack. It does not process account exports, HARs or artwork.
"""
import argparse
import json
import math
import re
from pathlib import Path

RADII = [0, 82, 162, 335, 493, 662, 846]
SLOTS = [1, 6, 16, 16, 40, 72, 72]
TOKEN = re.compile(r"[a-zA-Z0-9_.:+/\-]{1,160}")
KINDS = {"AddFlat", "AddPct", "MorePct", "Flag"}
KNOWN_NODE_TYPES = {"small", "notable", "keystone", "jewel", "gateway"}


def token(x):
    if not isinstance(x, str) or not TOKEN.fullmatch(x):
        raise ValueError("Unrecognized game identifier")
    return x


def card_text(x, limit=1600):
    # Preserve the public wording exactly, including empty descriptions and paragraph breaks.
    if not isinstance(x, str) or len(x) > limit or any((ord(c) < 32 and c not in "\t\n\r") or ord(c) == 127 for c in x):
        raise ValueError("Expected game tooltip text")
    return x


def number(x):
    if type(x) not in (int, float) or not math.isfinite(x) or abs(x) > 10**8:
        raise ValueError("Invalid numeric game value")
    return x


def position(placement, groups):
    o, s = placement["orbit"], placement["slot"]
    if type(o) is not int or not 0 <= o < len(SLOTS) or type(s) is not int or not 0 <= s < SLOTS[o]:
        raise ValueError("Unknown orbit or slot")
    count = SLOTS[o]
    if count in (16, 40):
        step = 30 if count == 16 else 10
        angle = sorted(set(range(0, 360, step)) | set(range(0, 360, 45)))[s]
    else:
        angle = s * 360 / count
    radians = math.radians(angle)
    group = groups[placement["group"]]
    return round(number(group["x"]) + RADII[o] * math.sin(radians), 2), round(number(group["y"]) - RADII[o] * math.cos(radians), 2)


def modifier(m):
    if m.get("kind") not in KINDS or set(m) - {"kind", "stat", "value", "bps", "flag", "tags", "when", "per"}:
        raise ValueError("Unsupported modifier structure")
    out = {"kind": m["kind"]}
    for k in ("stat", "flag"):
        if k in m:
            out[k] = token(m[k])
    for k in ("value", "bps"):
        if k in m:
            out[k] = number(m[k])
    if m.get("tags"):
        out["tags"] = [token(v) for v in m["tags"]]
    for k, allowed in (("when", {"recently", "not", "mana", "charges"}), ("per", {"source", "type", "every"})):
        if k in m:
            if not isinstance(m[k], dict) or set(m[k]) - allowed:
                raise ValueError("Unknown conditional modifier")
            out[k] = {key: (value if type(value) is bool else number(value) if isinstance(value, (int, float)) else token(value)) for key, value in m[k].items()}
    return out


def effect(m):
    if m["type"] == "Unlock":
        return {"type": "Unlock", "key": token(m["key"])}
    if m["type"] == "GrantSkillPoints":
        return {"type": "GrantSkillPoints", "amount": number(m["amount"])}
    raise ValueError("Unsupported game effect")


def generate(pack, filename):
    if not re.fullmatch(r"player-pack-[a-zA-Z0-9_-]+\.json", filename):
        raise ValueError("Expected the public asset's original player-pack-HASH.json filename")
    if not isinstance(pack, dict) or not {"tree", "version", "rules", "items", "affixes"} <= pack.keys() or any(k in pack for k in ("log", "equipment", "summary", "state", "pack")):
        raise ValueError("Expected standalone public content pack")
    tree = pack["tree"]
    nodes, groups = tree["nodes"], tree["groups"]
    if len(tree["startNodes"]) != 1:
        raise ValueError("Tree needs a single known starting node")
    root = token(tree["startNodes"][0])
    if root not in nodes:
        raise ValueError("Unknown starting node")
    out = []
    for id_, n in sorted(nodes.items()):
        if token(id_) != n["id"] or n["type"] not in KNOWN_NODE_TYPES:
            raise ValueError("Unsupported node ID or category")
        name = n["displayName"]
        if not isinstance(name, str) or len(name) > 80 or not name.isprintable():
            raise ValueError("Expected a short passive name")
        edges = [token(k) for k in n["edges"]]
        if len(set(edges)) != len(edges) or any(k == id_ or k not in nodes or id_ not in nodes[k]["edges"] for k in edges):
            raise ValueError("Missing, repeated, or asymmetric edge")
        x, y = position(n["placement"], groups)
        node = dict(id=id_, name=name, type=n["type"], x=x, y=y, edges=edges, attribute=token(n["attribute"]),
                    modifiers=[modifier(m) for m in n["modifiers"]], effects=[effect(m) for m in n["effects"]])
        for src, dest in (("description", "description"), ("flavour", "flavour"), ("command", "command"),
                          ("when", "activationWhen"), ("cost", "activationCost")):
            if src in n:
                node[dest] = card_text(n[src])
        if "notLive" in n:
            if type(n["notLive"]) is not bool:
                raise ValueError("Expected a boolean node availability flag")
            node["notLive"] = n["notLive"]
        for key in ("poor", "placeholder"):
            if n.get(key) is True:
                node[key] = True
        if "options" in n:
            node["options"] = []
            for m in n["options"]:
                oid = token(m["id"])
                option = dict(id=oid, name=oid.replace("_", " ").title(), modifiers=[modifier(x) for x in m["modifiers"]])
                if "text" in m:
                    option["text"] = card_text(m["text"])
                node["options"].append(option)
        out.append(node)
    return {"version": token(pack["version"]), "source": "https://potc.quin69.tv/assets/" + filename, "root": root, "nodes": out}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("public_pack", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    data = generate(json.loads(args.public_pack.read_text(encoding="utf-8")), args.public_pack.name)
    def encode(value):
        return json.dumps(value, ensure_ascii=True, separators=(",", ":"), allow_nan=False).replace("<", "\\u003c")

    # Every passive occupies one line to keep future game-data updates easy to review.
    nodes = data.pop("nodes")
    text = encode(data)[:-1] + ',"nodes":[\n' + ",\n".join(map(encode, nodes)) + "\n]}"
    args.output.write_text("// Public POTC definitions only. Regenerate with tools/generate-tree-index.py.\n"
                           "globalThis.POTC_TREE_DATA=" + text + ";\n", encoding="utf-8")


if __name__ == "__main__":
    main()
