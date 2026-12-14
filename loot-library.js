// Named saves are opt-in. Only the planner's canonical loot plan goes into a JSON file.
(function () {
  'use strict';
  const KEY = 'potc.community.loot-library.v1', LIMIT = 20, MAX_BYTES = 262144;
  function el(tag, cls, text) {
    const out = document.createElement(tag);
    if (cls) out.className = cls;
    if (text != null) out.textContent = text;
    return out;
  }
  function action(label, key, handler, cls) {
    const b = el('button', cls, label);
    b.type = 'button';
    b.dataset.action = key;
    b.addEventListener('click', handler);
    return b;
  }

  function mount({getPlan, loadPlan, validate, notify}) {
    const data = globalThis.POTC_LOOTBOX_DATA;
    const nodes = new Map(data.nodes.map(n => [n.id, n]));
    const goals = new Map(data.milestones.map(m => [m.id, m]));
    function stats(plan) {
      const earned = plan.goals.reduce((n, id) => n + (goals.get(id)?.points ?? 1), 0);
      const stage = 1 + data.stageBoxes.filter(count => plan.boxes >= count).length;
      return plan.nodes.length + ' / ' + earned + ' points spent · ' +
        (plan.built ? 'Stage ' + stage : 'Unbuilt') + ' · ' +
        plan.boxes + (plan.boxes === 1 ? ' box' : ' boxes');
    }
    function nodeName(id) {
      const suffix = id.match(/_(\d+)$/);
      return (nodes.get(id)?.displayName || id) + (suffix ? ' · ' + suffix[1] : '');
    }
    function option(plan, id) {
      const choice = plan.choices[id];
      return nodes.get(id)?.options?.find(o => o.id === choice)?.text || choice;
    }
    function compare({name, plan}) {
      const current = getPlan(), from = new Set(current.nodes), to = new Set(plan.nodes);
      const panel = el('div', 'bl-compare ll-compare');
      panel.tabIndex = -1;
      panel.append(el('h4', '', 'Changes if you load “' + name + '”'),
        el('p', '', 'Current · ' + stats(current)), el('p', '', 'Saved · ' + stats(plan)));
      function group(label, ids, render, open = true) {
        if (!ids.length) return;
        const details = el('details'), list = el('ul');
        details.open = open;
        for (const id of ids) {
          const item = el('li');
          render(item, id);
          list.append(item);
        }
        details.append(el('summary', '', label + ' (' + ids.length + ')'), list);
        panel.append(details);
      }
      const named = p => (item, id) => {
        item.append(nodeName(id));
        if (option(p, id)) item.append(el('span', '', option(p, id)));
      };
      group('Added nodes', plan.nodes.filter(id => !from.has(id)), named(plan));
      group('Removed nodes', current.nodes.filter(id => !to.has(id)), named(current));
      group('Changed choices', plan.nodes.filter(id => from.has(id) &&
        current.choices[id] !== plan.choices[id]), (item, id) => {
        item.append(nodeName(id), el('span', 'll-from', 'Current · ' + (option(current, id) || 'Unselected')),
          el('span', 'll-to', 'Saved · ' + (option(plan, id) || 'Unselected')));
      });
      if (!panel.querySelector('details')) panel.append(el('p', 'll-same', 'Same nodes and choices.'));
      const goal = (item, id) => item.append(goals.get(id)?.line || id);
      group('Goals gained', plan.goals.filter(id => !current.goals.includes(id)), goal, false);
      group('Goals lost', current.goals.filter(id => !plan.goals.includes(id)), goal, false);
      return panel;
    }

    const dlg = el('dialog', 'bl-dialog');
    dlg.id = 'loot-library';
    dlg.setAttribute('aria-labelledby', 'loot-build-title');
    dlg.innerHTML = `
      <div class="bl-heading">
        <div><h2 id="loot-build-title">Loot builds</h2><p id="loot-build-current"></p></div>
        <button id="loot-build-close" type="button">Close</button>
      </div>
      <div class="bl-body">
        <section class="bl-block">
          <form class="bl-nameform" autocomplete="off">
            <label>Build name<input id="loot-build-name" maxlength="60" required placeholder="Currency farming"></label>
            <button id="loot-build-save" type="submit" class="bl-primary">Save build</button>
          </form>
          <div class="bl-actions ll-files">
            <button id="loot-build-download" type="button">Download JSON</button>
            <button id="loot-build-import" type="button">Import JSON</button>
            <input id="loot-build-file" type="file" accept=".json,application/json" hidden>
          </div>
          <p class="bl-note">Files include only the Lootbox Tree, choices, goals and box count.</p>
          <p class="bl-status" role="status"></p>
        </section>
        <section class="ll-saved">
          <h3>Saved in this browser <span></span></h3>
          <div class="bl-list"></div>
        </section>
      </div>`;
    document.body.append(dlg);
    const find = selector => dlg.querySelector(selector);
    const nameInput = find('#loot-build-name'), list = find('.bl-list'), status = find('.bl-status');
    const form = find('form'), file = find('#loot-build-file'), importBtn = find('#loot-build-import');
    let raw, slots, revision = 0;

    function tell(message, error = false) {
      status.classList.toggle('ll-error', error);
      status.textContent = message;
      if (message) status.scrollIntoView({block:'nearest'});
    }
    function dismiss() {
      revision++;
      find('.ll-confirm')?.remove();
      find('.ll-compare')?.remove();
      find('[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
      tell('');
    }
    function ask(anchor, trigger, question, label, yes) {
      dismiss();
      const panel = el('div', 'll-confirm'), buttons = el('div', 'bl-actions');
      const cancel = action('Cancel', 'cancel', () => { dismiss(); trigger.focus(); });
      const confirm = action(label, 'confirm', () => { dismiss(); trigger.focus(); yes(); },
        label === 'Delete' ? 'bl-delete' : 'bl-primary');
      buttons.append(confirm, cancel);
      const prompt = el('p', '', question);
      prompt.id = 'loot-build-prompt';
      panel.append(prompt, buttons);
      panel.setAttribute('role', 'group');
      panel.setAttribute('aria-labelledby', prompt.id);
      anchor.after(panel);
      cancel.focus({preventScroll:true});
      panel.scrollIntoView({block:'nearest'});
    }
    function load(plan, label, anchor, trigger) {
      const apply = () => {
        try { loadPlan(plan); }
        catch (e) { tell(e.message || 'Unable to load this loot build.', true); return; }
        dlg.close();
        notify('Loaded ' + label + '.');
      };
      const active = getPlan();
      if (active.nodes.length || active.boxes || active.goals.length || active.built !== plan.built) {
        ask(anchor, trigger, 'Replace the current loot plan with ' + label + '? Unsaved edits will be lost.', 'Load', apply);
      } else apply();
    }
    function row(slot, index) {
      const wrap = el('div'), line = el('div', 'bl-row ll-row'), info = el('div', 'bl-info');
      const buttons = el('div', 'bl-actions');
      const {name} = slot;
      let plan;
      try { plan = validate(slot.plan); } catch { /* Keep incompatible slots until explicitly removed. */ }
      info.append(el('strong', '', name), el('span', '', plan ? stats(plan) : 'Incompatible loot build'));
      buttons.setAttribute('role', 'group');
      buttons.setAttribute('aria-label', name);
      if (plan) {
        const openBtn = action('Load', 'load', () => load(plan, '“' + name + '”', line, openBtn));
        const compareBtn = action('Compare', 'compare', () => {
          const expanded = compareBtn.getAttribute('aria-expanded') === 'true';
          dismiss();
          if (expanded) return;
          const panel = compare({name, plan});
          line.after(panel);
          compareBtn.setAttribute('aria-expanded', 'true');
          panel.focus({preventScroll:true});
          line.scrollIntoView({block:'start'});
        });
        compareBtn.setAttribute('aria-expanded', 'false');
        buttons.append(openBtn, compareBtn);
      }
      const remove = action('Delete', 'delete', () => ask(line, remove,
        'Delete “' + name + '” from this browser?', 'Delete', () => {
          if (write(slots.filter((_, i) => i !== index), 'Deleted “' + name + '”.')) nameInput.focus();
        }), 'bl-delete');
      buttons.append(remove);
      line.append(info, buttons);
      wrap.append(line);
      return wrap;
    }
    function refresh() {
      dismiss();
      list.replaceChildren();
      try {
        raw = localStorage.getItem(KEY);
        if (raw?.length > MAX_BYTES * LIMIT) throw Error();
        slots = raw === null ? [] : JSON.parse(raw);
        if (!Array.isArray(slots) || slots.length > LIMIT || slots.some(s =>
          !s || typeof s.name !== 'string' || !s.name.trim() || s.name.length > 60)) throw Error();
      } catch {
        slots = null;
        list.append(el('p', 'bl-note', 'Cannot read local saves. Download JSON to keep this plan.'));
      }
      find('#loot-build-save').disabled = !slots;
      find('.ll-saved h3 span').textContent = slots ? slots.length + ' / ' + LIMIT : '';
      if (!slots) return;
      if (!slots.length) list.append(el('p', 'bl-note', 'Save a build to compare it with your next plan.'));
      else list.append(...slots.map(row));
    }
    function write(next, message) {
      try {
        if (localStorage.getItem(KEY) !== raw) {
          refresh();
          tell('Saves changed in another tab. Check the list and try again.', true);
          return false;
        }
        if (next.length) localStorage.setItem(KEY, JSON.stringify(next));
        else localStorage.removeItem(KEY);
      } catch {
        tell('Could not update browser storage. Download JSON to keep this plan.', true);
        return false;
      }
      refresh();
      tell(message);
      return true;
    }
    nameInput.addEventListener('input', dismiss);
    form.addEventListener('submit', event => {
      event.preventDefault();
      dismiss();
      if (!slots) return;
      const name = nameInput.value.trim();
      if (!name) { nameInput.focus(); tell('Enter a build name.', true); return; }
      const existing = slots.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (!existing && slots.length >= LIMIT) {
        tell('All 20 slots are full. Replace a named build or delete one first.', true);
        return;
      }
      const save = () => {
        const next = [{name, plan:getPlan()}, ...slots.filter(s => s !== existing)];
        if (write(next, 'Saved “' + name + '”.')) nameInput.value = '';
      };
      if (existing) ask(form, find('#loot-build-save'), 'Replace the saved build “' + existing.name + '”?', 'Replace', save);
      else save();
    });
    find('#loot-build-download').onclick = () => {
      dismiss();
      try {
        const blob = new Blob([JSON.stringify(getPlan(), null, 2)], {type:'application/json'});
        const a = el('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'potc-loot-build.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      } catch { tell('Could not download the loot build.', true); }
    };
    importBtn.onclick = () => { dismiss(); file.click(); };
    file.onchange = async () => {
      const selected = file.files[0], token = revision;
      file.value = '';
      if (!selected) return;
      if (selected.size > MAX_BYTES) { tell('Choose a loot plan file up to 256 KB.', true); return; }
      try {
        const text = await selected.text();
        if (!dlg.open || token !== revision) return;
        const plan = validate(JSON.parse(text));
        load(plan, 'the imported loot build', find('.ll-files'), importBtn);
      } catch (e) {
        if (dlg.open && token === revision)
          tell(e instanceof SyntaxError ? 'Choose a valid loot build JSON file.' : e.message || 'Unable to import this file.', true);
      }
    };
    find('#loot-build-close').onclick = () => dlg.close();
    dlg.addEventListener('cancel', event => {
      if (find('.ll-confirm')) { event.preventDefault(); find('[data-action="cancel"]').click(); }
    });
    return {
      open() {
        if (dlg.open) return;
        nameInput.value = '';
        find('#loot-build-current').textContent = 'Current · ' + stats(getPlan());
        refresh();
        dlg.showModal();
        dlg.scrollTop = 0;
      }
    };
  }
  globalThis.POTCLootLibrary = {mount};
})();
