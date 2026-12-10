"""Run with python3 -m unittest discover -s tests -p test_tree_index.py."""
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import unittest

REPO = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("gen_index", REPO / "tools" / "generate-tree-index.py")
GEN = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(GEN)
JS_PREFIX = "globalThis.POTC_TREE_DATA="


class PublicIndexTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        source = (REPO / "tree-data.js").read_text(encoding="utf-8")
        payload = source.split("\n", 1)[1].strip()
        assert payload.startswith(JS_PREFIX) and payload.endswith(";")
        cls.data = json.loads(payload[len(JS_PREFIX):-1])

    def test_public_schema(self):
        self.assertEqual(set(self.data), {"version", "source", "root", "nodes"})
        self.assertRegex(self.data["source"], r"^https://potc\.quin69\.tv/assets/player-pack-[a-zA-Z0-9_-]+\.json$")
        allowed = {"id", "name", "type", "x", "y", "edges", "attribute", "modifiers", "effects", "poor", "placeholder", "options",
                   "description", "flavour", "command", "activationWhen", "activationCost", "notLive"}
        for node in self.data["nodes"]:
            self.assertFalse(set(node) - allowed)
            self.assertLessEqual(len(node["name"]), 80)
            self.assertTrue(all(math.isfinite(node[k]) for k in ("x", "y")))
            for option in node.get("options", []):
                self.assertFalse(set(option) - {"id", "name", "modifiers", "text"})
                self.assertTrue({"id", "name", "modifiers"} <= set(option))
            for mod in node["modifiers"] + [m for option in node.get("options", []) for m in option["modifiers"]]:
                self.assertEqual(GEN.modifier(mod), mod)
            for effect in node["effects"]:
                self.assertEqual(GEN.effect(effect), effect)

    def test_reciprocity_connectivity_and_version(self):
        records = self.data["nodes"]
        nodes = {n["id"]: set(n["edges"]) for n in records}
        self.assertEqual(len(nodes), len(records))
        for n in records:
            self.assertEqual(len(n["edges"]), len(nodes[n["id"]]))
            for v in n["edges"]:
                self.assertIn(n["id"], nodes[v])
        root = self.data["root"]
        visited, queue = {root}, [root]
        for v in queue:
            new = nodes[v] - visited
            queue.extend(new)
            visited.update(new)
        self.assertEqual(visited, nodes.keys())
        if self.data["version"] == "2.5.71+39648f11f9":
            self.assertEqual((len(nodes), sum(map(len, nodes.values())) // 2, root), (1182, 1265, "central_start"))
            self.assertEqual(sum(bool(n.get("options")) for n in records), 2)

    def test_shipped_tooltips_match_the_public_source(self):
        if self.data["version"] != "2.5.71+39648f11f9":
            self.skipTest("This fingerprint pins public pack 2.5.71+39648f11f9")
        records = self.data["nodes"]
        self.assertTrue(all("description" in n for n in records))
        self.assertEqual(sum(bool(n["description"]) for n in records), 1170)
        self.assertTrue(all(n["type"] == "jewel" for n in records if n["description"] == ""))
        self.assertEqual(sum("flavour" in n for n in records), 26)
        self.assertEqual(sum("command" in n for n in records), 4)
        self.assertEqual(sum("activationWhen" in n for n in records), 4)
        self.assertEqual(sum("activationCost" in n for n in records), 2)
        self.assertEqual(sum(len(n.get("options", [])) for n in records), 22)
        aliases = {"name": "displayName", "description": "description", "flavour": "flavour",
                   "command": "command", "activationWhen": "when", "activationCost": "cost"}
        text = {}
        for node in records:
            row = {dest: node[src] for src, dest in aliases.items() if src in node}
            if "options" in node:
                row["options"] = {o["id"]: o["text"] for o in node["options"]}
            text[node["id"]] = row
        payload = json.dumps(text, ensure_ascii=True, sort_keys=True, separators=(",", ":")).encode()
        # Computed independently from player-pack-AotQ1qZX.json, keyed by official node and option ID.
        self.assertEqual(hashlib.sha256(payload).hexdigest(), "eeb8214bcfbbfd9c98e5fa80fa9a4206908f987fd45fcbc5411a332d883a4088")

    def test_omitted_and_empty_descriptions_are_distinct(self):
        pack = dict(version="synthetic", rules={}, items={}, affixes={}, tree={
            "startNodes": ["root"], "groups": {"g": {"x": 0, "y": 0}},
            "nodes": {"root": dict(id="root", type="small", attribute="start", displayName="Start",
                                   edges=[], placement={"group": "g", "slot": 0, "orbit": 0}, modifiers=[], effects=[])}
        })
        go = lambda: GEN.generate(pack, "player-pack-synthetic.json")["nodes"][0]
        self.assertNotIn("description", go())
        self.assertNotIn("notLive", go())
        pack["tree"]["nodes"]["root"]["notLive"] = True
        self.assertIs(go()["notLive"], True)
        pack["tree"]["nodes"]["root"]["description"] = ""
        self.assertEqual(go()["description"], "")
        pack["tree"]["nodes"]["root"]["description"] = "One line\nA second line"
        self.assertEqual(go()["description"], "One line\nA second line")

    def test_private_exports_are_not_accepted(self):
        for d in ({"log": {}}, {"pack": {}}, {"equipment": {}, "summary": {}, "tree": {}}):
            with self.assertRaises(ValueError):
                GEN.generate(d, "player-pack-test.json")
        with self.assertRaises(ValueError):
            GEN.generate({}, "private-character-snapshot.json")


if __name__ == "__main__":
    unittest.main()
