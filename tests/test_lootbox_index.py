"""Regression checks for the public Lootbox Tree data and its generator."""
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('lootbox_index', ROOT / 'tools' / 'generate-lootbox-data.py')
GEN = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(GEN)


def fixture():
    def node(name, x, kind='small', **fields):
        return dict(id=name, displayName=name.title(), branch='example', kind=kind,
                    description='Effect', stage=1, placement=dict(x=x, y=23), **fields)
    nodes = [
        node('start', 0, 'root'),
        node('first', 5, needs=['start']),
        node('second', 10, needs=['first']),
        node('end', 15, 'notable', needs=['first', 'second'],
             options=[dict(id='a', text='Choose A'), dict(id='b', text='Choose B')])
    ]
    nodes[-1]['description'] = ''
    rules = {'stageBoxes': [10, 20], 'milestones': [
        dict(id='box', line='Open two boxes', when=dict(kind='boxes_opened', count=2), points=1),
        dict(id='other', line='Complete a deed', when=dict(kind='deed', count=4), points=1)
    ]}
    return {'version': 'synthetic', 'lootboxTree': nodes, 'rules': {'lootboxTree': rules}}


class LootboxIndexTest(unittest.TestCase):
    def test_shipped_index_preserves_verified_game_data(self):
        raw = (ROOT / 'lootbox-data.js').read_text(encoding='utf-8').split('\n', 1)[1].strip()
        prefix = 'globalThis.POTC_LOOTBOX_DATA='
        self.assertTrue(raw.startswith(prefix) and raw.endswith(';'))
        data = json.loads(raw[len(prefix):-1])
        self.assertEqual(data.pop('version'), '2.5.82+f4fecd9f99')
        nodes = data['nodes']
        self.assertEqual(len(nodes), 88)
        self.assertEqual(len({(n['placement']['x'], n['placement']['y']) for n in nodes}), 88)
        self.assertEqual(sum(len(n.get('needs', [])) for n in nodes), 88)
        self.assertEqual(sum('options' in n for n in nodes), 16)
        self.assertEqual(sum(len(n.get('options', [])) for n in nodes), 66)
        self.assertEqual(sum('look' in n for n in nodes), 8)
        self.assertEqual(len(data['milestones']), 28)
        self.assertEqual([m['boxes'] for m in data['milestones'] if 'boxes' in m],
                         [1, 5, 15, 40, 60, 90, 175, 250])
        # Independent digest of all original nodes and projected goals from
        # player-pack-DRJrFh0s.json, player-pack-CCSaVCTd.json,
        # player-pack-Cxy4IHmZ.json and player-pack-DlIn3Xp2.json.
        encoded = json.dumps(data, sort_keys=True, separators=(',', ':')).encode()
        self.assertEqual(hashlib.sha256(encoded).hexdigest(),
                         'f6ec8d7c441690b725717c9fd688ba508ba153d4c0265cdf231a4c0d1b05e2f1')

    def test_only_public_fields_are_projected(self):
        src = fixture()
        for key in ('equipment', 'summary', 'state', 'pack', 'lootbox', 'account', 'log'):
            with self.subTest(field=key), self.assertRaises(ValueError):
                GEN.reference({**src, key: {}})
        src['lootboxTree'][1]['placement']['private'] = 'other'
        src['lootboxTree'][-1]['options'][0]['private'] = 'other'
        src['rules']['lootboxTree']['milestones'][0]['private'] = 'other'
        data = GEN.reference(src)
        self.assertNotIn('private', json.dumps(data))
        self.assertEqual(data['nodes'][-1]['needs'], ['first', 'second'])
        self.assertEqual(data['milestones'][0]['boxes'], 2)
        self.assertNotIn('boxes', data['milestones'][1])

    def test_invalid_graphs_and_effects_are_rejected(self):
        for index, changes in [
            (0, {'kind': 'small'}), (1, {'kind': 'root'}), (1, {'id': 'second'}),
            (1, {'needs': ['missing']}), (1, {'needs': []}), (1, {'needs': ['start', 'start']}),
            (1, {'needs': ['second']}), (1, {'needs': ['start', 'second']}),
            (1, {'opposes': ['start']}), (1, {'opposes': ['missing']}), (1, {'stage': 4}),
            (1, {'stage': 2}), (1, {'placement': {'x': 0, 'y': 23}}),
            (1, {'placement': {'x': float('nan'), 'y': 12}}), (1, {'placement': {'x': 1}}),
            (1, {'look': {}}), (1, {'description': ''}), (1, {'id': '__proto__'}),
            (3, {'options': [{'id': 'a', 'text': 'A'}, {'id': 'a', 'text': 'B'}]}),
            (3, {'options': [{'id': 'a', 'text': ''}, {'id': 'b', 'text': 'B'}]})
        ]:
            with self.subTest(index=index, changes=changes), self.assertRaises(ValueError):
                src = fixture()
                src['lootboxTree'][index].update(changes)
                GEN.reference(src)

    def test_invalid_goals_and_thresholds_are_rejected(self):
        for changes in [{'id': 'other'}, {'points': 0}, {'points': True}, {'line': ''},
                        {'when': {'kind': 'boxes_opened', 'count': 2.5}}]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                src = fixture()
                src['rules']['lootboxTree']['milestones'][0].update(changes)
                GEN.reference(src)
        for thresholds in [[10, 10], [20, 10], [0], [False]]:
            with self.subTest(thresholds=thresholds), self.assertRaises(ValueError):
                src = fixture()
                src['rules']['lootboxTree']['stageBoxes'] = thresholds
                GEN.reference(src)


if __name__ == '__main__':
    unittest.main()
