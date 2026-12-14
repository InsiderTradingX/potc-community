#!/usr/bin/env python3
"""Extract the Lootbox Tree planner index from a standalone public player pack."""
import argparse
from graphlib import TopologicalSorter
import json
import math
import re
from pathlib import Path


def token(value):
    if (not isinstance(value, str) or not re.fullmatch(r'[A-Za-z0-9_.+-]{1,120}', value)
            or value in {'__proto__', 'constructor', 'prototype'}):
        raise ValueError('Invalid Lootbox Tree identifier')
    return value


def text(value, allow_empty=False):
    if (not isinstance(value, str) or len(value) > 1800 or (not allow_empty and not value.strip())
            or any(ord(c) < 32 and c not in '\n\r\t' for c in value)):
        raise ValueError('Expected a public Lootbox Tree description')
    return value


def positive(value):
    if type(value) is not int or not 0 < value <= 2**53 - 1:
        raise ValueError('Expected a positive integer')
    return value


def rows(value):
    if not isinstance(value, list) or not all(isinstance(row, dict) for row in value):
        raise ValueError('Expected a list of game definitions')
    return value


def unique_ids(entries):
    ids = {entry['id'] for entry in entries}
    if len(ids) != len(entries):
        raise ValueError('Duplicate Lootbox Tree identifiers')
    return ids


def extract_node(node, max_stage):
    kind = node.get('kind')
    if kind not in ('small', 'notable', 'entry', 'keystone', 'root'):
        raise ValueError('Unknown Lootbox Tree node kind')
    record = dict(id=token(node.get('id')), branch=token(node.get('branch')),
                  displayName=text(node.get('displayName')), kind=kind, stage=positive(node.get('stage')))
    if record['stage'] > max_stage:
        raise ValueError('Missing Lootbox Tree stage threshold')
    placement = node.get('placement')
    if not isinstance(placement, dict):
        raise ValueError('Missing node placement')
    xy = {key: placement.get(key) for key in ('x', 'y')}
    if any(type(v) not in (int, float) or abs(v) > 10**8 or not math.isfinite(v) for v in xy.values()):
        raise ValueError('Invalid node placement')
    record['placement'] = xy
    if 'look' in node:
        record['look'] = token(node['look'])
    for key in ('needs', 'opposes'):
        links = node.get(key, [])
        if not isinstance(links, list):
            raise ValueError('Expected a list of node links')
        if links:
            record[key] = [token(k) for k in links]
            if len(set(links)) != len(links) or record['id'] in links:
                raise ValueError('Repeated or circular node link')
    if 'options' in node:
        options = [{'id': token(x.get('id')), 'text': text(x.get('text'))} for x in rows(node['options'])]
        if len(unique_ids(options)) < 2:
            raise ValueError('Choice nodes must offer at least two options')
        record['options'] = options
    record['description'] = text(node.get('description'), kind == 'root' or 'options' in record)
    return record


def reference(pack):
    if (not isinstance(pack, dict) or not {'version', 'rules', 'lootboxTree'} <= pack.keys()
            or set(pack) & {'pack', 'equipment', 'summary', 'state', 'log', 'lootbox', 'account'}):
        raise ValueError('Expected only public game data')
    rules = pack['rules']['lootboxTree']
    stages = [positive(n) for n in rules['stageBoxes']]
    if stages != sorted(set(stages)):
        raise ValueError('Stage thresholds must increase')
    milestones = []
    for m in rows(rules['milestones']):
        goal = dict(id=token(m.get('id')), line=text(m.get('line')), points=positive(m.get('points')))
        condition = m.get('when')
        if not isinstance(condition, dict) or condition.get('kind') not in ('boxes_opened', 'deed', 'found'):
            raise ValueError('Unknown milestone condition')
        if condition['kind'] == 'boxes_opened':
            goal['boxes'] = positive(condition.get('count'))
        milestones.append(goal)
    unique_ids(milestones)
    nodes = [extract_node(n, len(stages)+1) for n in rows(pack['lootboxTree'])]
    ids = unique_ids(nodes)
    if len({tuple(n['placement'].values()) for n in nodes}) != len(nodes):
        raise ValueError('Two Lootbox Tree nodes share the same position')
    roots = [n for n in nodes if n['kind'] == 'root']
    if len(roots) != 1 or roots[0]['stage'] != 1 or roots[0].get('needs'):
        raise ValueError('Expected one free stage-one root')
    by_id = {n['id']: n for n in nodes}
    for n in nodes:
        parents = set(n.get('needs', []))
        blocked = set(n.get('opposes', []))
        if not (parents | blocked) <= ids or parents & blocked:
            raise ValueError('Unknown or contradictory node links')
        if n['kind'] != 'root' and not any(by_id[k]['stage'] <= n['stage'] for k in parents):
            raise ValueError('No path into node at its stated stage')
    # Acyclic dependencies plus a single node without prerequisites imply every
    # node has a path back to the root, even if the source order changes.
    TopologicalSorter({n['id']: n.get('needs', []) for n in nodes}).prepare()
    return {'version': token(pack['version']), 'stageBoxes': stages, 'milestones': milestones, 'nodes': nodes}


def encode(value):
    return json.dumps(value, separators=(',', ':'), allow_nan=False).replace('<', r'\u003c')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('public_pack', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if not re.fullmatch(r'player-pack-[a-zA-Z0-9_-]+\.json', args.public_pack.name):
        parser.error('Keep the original public player-pack-HASH.json filename')
    data = reference(json.loads(args.public_pack.read_text(encoding='utf-8')))
    lines = ',\n'.join(map(encode, data.pop('nodes')))
    args.output.write_text('// Generated by tools/generate-lootbox-data.py from public definitions.\n'
                           + 'globalThis.POTC_LOOTBOX_DATA=' + encode(data)[:-1] + ',"nodes":[\n'
                           + lines + '\n]};\n', encoding='utf-8')
