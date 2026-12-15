#!/usr/bin/env python3
"""Write the item guide to stdout from a standalone public POTC player pack.

Usage: python tools/build_wiki_items.py player-pack-HASH.json > wiki-items.js

The pack supplies names, effects, stack limits, costs and activation methods.
Command arguments, desktop and touch actions, and follow-up examples were
checked against the 2.5.80 charge, ability, inventory and Hideout UI.
"""
import argparse
import json
import re
from pathlib import Path

REVIEWED = {'2.5.80+eb92dfe34b', '2.5.80+7324ea71c7',
            '2.5.81+94111d4f1a', '2.5.82+f4fecd9f99'}

# These spend a Charge after the item has been used from the Stash.
# Each example with a token represents a token the reader must replace.
CHARGES = {
    'message': ('$showmessage <message>', 'Write the message to show on the Message Overlay.', '$showmessage Hello chat!'),
    'song': ('$songrequest <song>', 'Add the song you want to request on Spotify.', '$songrequest Darude Sandstorm'),
    'mediashare': ('$mediashare <Media Token>', 'Paste the clip’s eight-character token from your Media Library, including its braces.', '$mediashare {abc12345}'),
    'tts': ('$tts <message>', 'Add the words you want read aloud on the Main Overlay.', '$tts Hello chat!'),
    'ai_song': ('$aisong <Media Token> [start time]', 'Paste your AI Song token with its braces. Leave off the time to start at the beginning, or add 1:30 to start 90 seconds in.', '$aisong {abc12345} 1:30'),
    'voicefx': ('$voicefx <effect name>', 'Add a VoiceFX name to change the streamer’s voice.', '$voicefx software'),
    'add_emote': ('$addemote <7TV name or link>', 'Give the 7TV emote’s exact name or link to add it to the channel temporarily.', ''),
    'camfx': ('$camfx <effect name>', 'Add a CamFX name to change the streamer’s camera.', '$camfx clown'),
    'skip': ('$skip', 'Use during someone else’s Main Overlay media. You get the Charge back if the skip fails. Song Requests use votes instead.', ''),
    'sfx': ('$sfx <sound name>', 'Use the sound’s exact name from Effects → SFX.', ''),
    'show_emote': ('$$ <emote>', 'Use two dollar signs and a space. Use a global Twitch or 7TV emote, or one from this channel.', '$$ Kappa'),
}

# Prefix, suffix, how to fill it in, and special effects or restrictions.
CHAT = {
    'benevolent_leader': ('$benevolence', ' <redemption name>',
                          'Copy the full name of the reward from Twitch’s Channel Points list after the command.',
                          'Check the current cost before using another copy.'),
    'contraband_emote': ('$contrabandemote', ' <7TV name or link>',
                         'Paste the exact name or link of the 7TV emote after the command.',
                         'This uses the item directly, so you do not need an Add Emote Charge.'),
    'curse_of_the_weeb': ('$curse', ' @name',
                          'Replace @name with the other player’s Twitch handle. Keep the @.',
                          'Each stack lasts one hour, up to three stacks. The affected player can type AYAYA or CRYAYA to clear one stack.'),
    'giveaway_garry': ('!giveaway', ' <emote>',
                       'Start with an exclamation mark and add the emote for the giveaway.',
                       'Each entrant has one ticket, with Luck Chance adding to it.'),
    'restraining_order': ('$restrainingorder', '',
                          'Send the command alone. The effect waits for someone to @ you.',
                          'Moderators and the streamer are exempt.'),
    'silencer': ('$silencer', '',
                 'Send it before your next Main Overlay media, then queue that media normally.',
                 'Use Main Overlay media such as TTS or Mediashare. A Spotify Song Request plays outside the Main Overlay.'),
    'skippers_no_skipping': ('$skippersnoskipping', '',
                             'Send the command alone when you want the timed buff to start.',
                             'Duration modifiers can change the 60-second window. Skip Avoidance caps at 100%.'),
    'tard_maxxer': ('$tardmax', ' @name',
                    'Replace @name with another player’s Twitch handle. Keep the @. The streamer is ineligible.',
                    'The player still needs to submit their own media. This buff protects one play.'),
    'taunting_stick': ('$taunt', '',
                       'Send the command alone to use the stick. Check the backfire risk first.',
                       'Taunt costs no Mana. A 3,000-second Timeout lasts 50 minutes.'),
    'wheel_ticket': ('$wheel', '',
                     'Send the command alone to request a spin. Check the possible penalties first.',
                     'Check whether the wheel spins within 30 minutes. If it does not, you keep the ticket.'),
}

# Additional context beyond the short effect printed on each item.
EXTRA = {
    'ankle_monitor': 'While On Parole, send only emotes. Any other message ends parole and puts you back in Timeout for the time left.',
    'ascii_nft': 'Confirm only if you want to post in chat now. The game chooses the artwork.',
    'curse_removal_potion': 'If several Curses are active, the potion chooses randomly. Check your remaining stacks before using another.',
    'emote_sale': 'Confirm when the channel is ready to use the 30-second sale. Players still have to redeem Add Emote themselves.',
    'f2p': 'Confirm to send the request. The streamer decides whether to grant it.',
    'fish': '10,000 seconds is 2 hours, 46 minutes and 40 seconds. This can extend a shorter Timeout.',
    'get_out_of_jail_card': 'You can chat normally once the Timeout clears. The Ankle Monitor has a separate parole condition.',
    'giga_shard': 'Check the current and maximum counts on your charge bar first. The more empty slots you have, the more this can restore.',
    'magic_dice': 'If the dice differ, the Timeout continues.',
    'man_milk': 'Check how many copies your next use requires and keep that many available.',
    'mana_potion': 'Check how much Mana you are missing first. A skill or an AI Slop Machine job may need that Mana.',
    'vip_ticket': 'The 30-day reward is channel VIP status. A Twitch subscription is a separate reward.',
    'regret': 'Open Passive Skills and refund a node. If other passives depend on it, refund those first. Each refund spends one Refund Point and returns one Passive Skill Point.',
    'subathon_ticket': 'If you win, check the Loot Pile in your Hideout.',
}

# One target and a decision tip per type. Do not infer prefix-only or suffix-only
# behaviour from the two alternate Annulment IDs. Their public effects match.
CRAFT = {
    'wisdom': ('An Unidentified item', 'Identify it before equipping, socketing, combining or crafting. Wisdom is the exception that can identify a Corrupted item.'),
    'transmutation': ('A Normal item', 'The result has one modifier. Use Augmentation to add another if the base has room.'),
    'augmentation': ('A Magic item with room for a modifier', 'Keeps the existing roll. A Magic item usually fits one prefix and one suffix, unless its base says otherwise.'),
    'alteration': ('A Magic item', 'Use this to start over. Choose Augmentation if you want to keep the current modifier and add another.'),
    'regal': ('A Magic item', 'Check that you like the existing rolls before upgrading. A Rare item usually fits two prefixes and two suffixes.'),
    'scouring': ('Gear with removable modifiers', 'This clears the removable modifiers. Fractured modifiers are locked. Double-check the target before applying.'),
    'chaos': ('An item with a removable modifier', 'You cannot choose which modifier gets replaced. A good roll can be lost.'),
    'exalted': ('A Rare item with room for a modifier', 'Check its prefixes and suffixes. Most Rare bases allow two of each.'),
    'divine': ('An item with variable explicit values', 'Look below the dividing line. Values can go down as well as up. Locked Fractured values stay fixed.'),
    'blessed': ('An item with variable implicit values', 'Look above the dividing line. To change values below it, check a Divine Orb instead.'),
    'annulment': ('An item with a removable modifier', 'There is no guaranteed modifier choice in the displayed rule. A modifier you want to keep can be lost.'),
    'master': ('Equipment below its Rune Socket limit', 'Body Armour usually holds two Rune Sockets. Helmets, Gloves and Boots usually hold one. Jewellery cannot receive a Master Orb. An item with a fixed socket count keeps that count.'),
    'chance': ('A Normal item', 'The result is random. For a predictable upgrade to Magic, use an Orb of Transmutation.'),
    'mythic_chance': ('A Normal item you can afford to lose', 'The item can be destroyed. Use this only if you accept losing the base entirely.'),
    'fracturing': ('A Rare item with four modifiers', 'The chosen modifier becomes locked. You cannot reroll its values or remove it with currency afterward.'),
    'vaal': ('An eligible item you have finished crafting', 'Corruption prevents further currency changes other than identification and blocks the Combinator Bench. Apply other currency first.'),
}

# Links use the original public IDs. '*' marks another item rather than a term.
LINKS = {
    'boss_ticket': ['combat'],
    'ankle_monitor': ['buff-on-parole', 'timeout', '*get_out_of_jail_card'],
    'benevolent_leader': ['redemption', 'channel-points', '*emote_sale'],
    'contraband_emote': ['emote-blacklist', '*emote_essence'],
    'curse_of_the_weeb': ['buff-weeb-curse', '*curse_removal_potion'],
    'curse_removal_potion': ['curse', 'buff-weeb-curse'],
    'emote_sale': ['media-add-emote', 'channel-points', '*emote_essence'],
    'f2p': ['buff-on-the-gift-list', 'subscription-tier'],
    'fish': ['timeout', 'permanent-ban'],
    'get_out_of_jail_card': ['timeout', '*ankle_monitor', '*magic_dice'],
    'giga_shard': ['charge', '*brain_frog', '*broadcast_stone'],
    'giveaway_garry': ['lootbox-giveaway', 'luck-chance', '*lootbox'],
    'magic_dice': ['timeout', '*get_out_of_jail_card'],
    'man_milk': ['life'],
    'mana_potion': ['mana', 'ai-slop-machine'],
    'restraining_order': ['buff-restraining-order', 'timeout'],
    'silencer': ['buff-silencer', 'main-overlay'],
    'skippers_no_skipping': ['skip-avoidance', '*tard_maxxer'],
    'tard_maxxer': ['main-overlay', '*skippers_no_skipping', 'skip-avoidance'],
    'taunting_stick': ['backfire', 'skill-taunt', 'timeout'],
    'wheel_ticket': ['timeout'],
    'regret': ['refund-point', 'passive-skill-point'],
    'subathon_ticket': ['*lootbox', 'loot-pile'],
    'lootbox': ['lootbox-tree', 'loot-pile', 'item-level', '*wisdom'],
    'starter_box': ['loot-pile', '*wisdom', '*transmutation', '*augmentation', '*alteration'],
    'wisdom': ['unidentified', 'corrupted', '*transmutation'],
    'alteration': ['magic', '*augmentation', '*regal'],
    'augmentation': ['magic', '*alteration', '*regal'],
    'transmutation': ['normal', '*augmentation', '*alteration'],
    'regal': ['rare', '*exalted'],
    'exalted': ['rare', '*regal'],
    'fracturing': ['fractured', 'rare'],
    'vaal': ['corrupted', 'socket', '*master'],
    'master': ['socket', 'rune', 'tag-jewellery', '*rune_of_sharing'],
    'divine': ['explicit', '*blessed', 'fractured'],
    'blessed': ['implicit', '*divine'],
    'scouring': ['fractured', '*transmutation'],
    'chance': ['rarity', '*mythic_chance', '*transmutation'],
    'mythic_chance': ['unique', '*chance'],
    'annulment': ['modifier', 'fractured', '*chaos'],
    'chaos': ['modifier', '*annulment'],
}


# Put the actual consequence in the search result, especially when the game’s
# first tooltip line only names a buff or omits a penalty.
SUMMARIES = {
    'ankle_monitor': 'Ends a temporary Timeout and puts you On Parole for the remaining time.',
    'curse_of_the_weeb': 'Deletes a player’s chat messages while Weeb Curse is active. Aiming at a moderator or the streamer backfires.',
    'restraining_order': 'Gives the next eligible player who mentions you with @ a 777-second Timeout.',
    'tard_maxxer': 'Protects another player’s next Main Overlay media from skips.',
    'silencer': 'Mutes the streamer for the duration of your next Main Overlay media.',
    'skippers_no_skipping': 'Adds 100 percentage points to Skip Avoidance for a base duration of 60 seconds.',
    'magic_dice': 'Rolls two dice and removes a temporary Timeout on doubles.',
    'fish': 'Sets your Timeout to 10,000 seconds, even if you do not have one yet.',
    'taunting_stick': 'Taunts the streamer with a 90% risk of a 3,000-second Timeout for you.',
    'wheel_ticket': 'Spins the wheel for a reward or a Timeout of 1, 3 or 14 days.',
}


def fact(label, value):
    return {'label': label, 'value': str(value)}


def command(text, note, example=''):
    result = {'text': text, 'copy': text.split()[0], 'note': note}
    if example:
        result['example'] = example
    return result


def check(condition, name):
    if not condition:
        raise ValueError('Review wiki instructions for ' + name)


def build_record(item, pack):
    key = item['id']
    name = item['name']
    base = 'annulment' if key in ('prefix_annulment', 'suffix_annulment') else key
    lines = item['description'].splitlines()
    first = lines.pop(0)
    summary = SUMMARIES.get(key, first + '.')
    if key == 'fish':
        lines = lines[1:]
    elif key == 'wheel_ticket':
        lines = []
    facts, steps, commands, sections, tags = [], [], [], [], []
    links = list(LINKS.get(base, []))
    effects = item.get('consumable', {}).get('immediateEffects', [])
    charge = next((e for e in effects if e['type'] == 'GrantCharge'), None)
    if key == 'boss_ticket':
        check(item['command'] == '$boss', name)
        badge = 'Coming soon'
        summary = 'The game lists a ticket for fighting your next undefeated Boss. The Bosses and Arena menu is marked “Coming soon”.'
        steps = ['Open Skills (K) and check availability before trying to spend a ticket.',
                 'The listed Twitch command is $boss with no arguments.']
        tags += ['chat', '$boss', 'combat', 'arena']
    elif 'command' in item:
        prefix, argument, note, result = CHAT[key]
        check(item['command'].split()[0] == prefix and prefix in item['when'], name)
        badge = 'Twitch chat'
        commands.append(command(prefix + argument, note))
        steps = [f'Open Stats (C) and check your Stash for {name}.', 'Send the command in the streamer’s Twitch chat.', result]
        tags += ['consumable', 'chat', prefix]
        if key == 'giveaway_garry':
            lines.append('For an on-stream codeword, use the Giveaway Booth in the Hideout. Sending the codeword in chat gives you a Timeout.')
        if 'targeted' in item['tags']:
            tags.append('targeted')
    elif item.get('type') == 'consumable':
        check('Stash' in item['when'], name)
        badge = 'Stash → Charge' if charge else 'Stash'
        action = f'Open Stats (C) and right-click {name} in your Stash. On touch, tap the item and select Use.'
        tags += ['right click', 'consumable', 'stash']
        if key == 'regret':
            tags += ['refund', 'respec', 'currency']
        if charge:
            kind = charge['chargeType']
            check(charge['amount'] == 1 and kind in CHARGES, name)
            text, note, example = CHARGES[kind]
            steps = ['Check that this Charge is below its cap. The default cap is one. Excess Charges are lost.',
                     action, 'To spend the Charge later, send the command in Twitch chat.']
            commands.append(command(text, 'After using the item, spend one Charge. ' + note, example))
            links += ['charge', '*giga_shard']
            tags += ['charge', text.split()[0], kind.replace('_', ' ')]
        else:
            if 'Timed Out' in item['when']:
                steps.append('Use while Timed Out. This cannot clear a Permanent Ban.')
                lines = []
            if key in ('giga_shard', 'fish', 'mana_potion', 'man_milk'):
                steps += [EXTRA[key], action]
            else:
                steps += [action, EXTRA[key]]
    elif key in pack['orbs']:
        badge = 'Currency'
        target, tip = CRAFT[base]
        facts.append(fact('Target', target))
        steps = ['Open Stats (C) and right-click the currency in your Stash. On touch, tap it and choose Apply to.',
                 'Left-click or tap an eligible target to spend the currency. Check the item first.']
        lines.append(tip)
        if key != 'wisdom':
            lines.append('The target must be identified and uncorrupted.')
        tags += ['currency', 'crafting', 'stash', 'right click', pack['orbs'][key]['shortLabel']]
    elif key in pack['runes']:
        badge = 'Rune'
        steps = ['Open Stats (C) and find identified equipment with an empty Rune Socket. You can use gear in your Stash or gear you are wearing.',
                 'Place the Rune in that socket. On touch, choose Put in Rune Socket, then select the socket.',
                 'Equip the piece to receive the modifier.']
        lines += ['Remove a Rune before replacing it. Putting another Rune into a filled socket destroys the original.',
                  'A Master Orb can add a socket below the item’s limit.']
        links += ['rune', 'socket', '*master']
        tags += ['rune', 'socket', 'equipment']
    elif item.get('type') == 'lootbox':
        badge = 'Loot Pile'
        if key == 'starter_box':
            starter = pack['rules']['hideout']['starterBox']
            check((starter['gold'], starter['equipmentMin'], starter['equipmentMax']) == (10, 2, 3), name)
            summary = 'Contains 10 Gold, two or three pieces of equipment and a set of crafting supplies.'
            facts += [fact(pack['items'][k]['name'], count) for k, count in starter['items'].items()]
        else:
            check(key == 'lootbox', name)
            steps.append('Check your Lootbox Tree first. Its allocated passives apply at the moment you open the box.')
            lines.append('The box’s item level is set when you earn it, up to level 85. Waiting to open it does not raise that level.')
        steps += [f'Open your Hideout (H) and click the {name} on the Loot Pile.',
                  'Pick up the rewards from the pile. Items go to your Stash and picked-up Gold goes to your balance.']
        if key == 'starter_box':
            lines.append('The Starter Box and everything in it are Quest Loot. They stay on the pile until collected. The Lootbox Tree does not change these rewards.')
        else:
            lines.append('Open ordinary boxes within 7 days, then collect drops within 48 hours. Quest Loot stays until collected.')
        tags += ['hideout', 'loot pile', 'box']
    else:
        raise ValueError('No usage guide for ' + key)

    if item.get('found'):
        facts.append(fact('Found in', 'Lootboxes'))
    elif key == 'vip_ticket':
        lines.append('The current item list no longer marks this ticket as a Lootbox drop. If you already have one, check the Stash action.')
    facts.append(fact('Stack limit', item['maxStackSize']))
    if item.get('cost') and key not in ('wheel_ticket', 'curse_of_the_weeb'):
        lines += item['cost'].splitlines()[-1:]
    if lines:
        sections.append({'heading': 'What to watch for', 'lines': [line.rstrip('.')+'.' for line in lines]})
    result = {'id': 'item-'+key, 'category': 'Items', 'title': name, 'summary': summary,
              'badge': badge, 'steps': steps, 'facts': facts, 'tags': tags}
    if commands:
        result['commands'] = commands
    if sections:
        result['sections'] = sections
    if links:
        result['related'] = [('item-'+link[1:]) if link.startswith('*') else ('keyword-'+link) for link in links]
    return result


def build(pack):
    if not isinstance(pack, dict) or any(k in pack for k in ('pack', 'log', 'equipment', 'summary', 'state')):
        raise ValueError('Expected a standalone public player pack')
    check(pack.get('version') in REVIEWED, 'this game version')
    check(pack['rules']['charges']['defaultCap'] == 1, 'default charge limit')
    items = pack['items']
    valid = {'keyword-'+k['id'] for k in pack['keywords']} | {'item-'+k for k in items}
    result = []
    for key, item in sorted(items.items()):
        check(item['id'] == key, key)
        entry = build_record(item, pack)
        check(set(entry.get('related', [])).issubset(valid), entry['title']+' links')
        result.append(entry)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('public_pack', type=Path)
    args = parser.parse_args()
    if not re.fullmatch(r'player-pack-[a-zA-Z0-9_-]+\.json', args.public_pack.name):
        parser.error('Keep the original public player-pack-HASH.json filename')
    pack = json.loads(args.public_pack.read_text(encoding='utf-8'))
    records = build(pack)
    print('// Public POTC '+pack['version']+' item guide. Generated by tools/build_wiki_items.py.')
    print('globalThis.POTC_WIKI_ITEMS = [')
    print(',\n'.join(json.dumps(row, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
                      .replace('<', r'\u003c') for row in records))
    print('];')
