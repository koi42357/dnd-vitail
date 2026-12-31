/* 載入清單：新增檔案時，在對應的區塊加一行就會被載入（完整說明見 docs/MODDING.md） */
(function (root) {
  'use strict';
  const F = root.VITRAIL_FILES = {
    core: ['core/ns'],
    rules: ['rules/combat', 'rules/run', 'rules/dungeon', 'rules/events', 'rules/explore', 'rules/meta', 'rules/bot', 'rules/advice'],
    art: ['art/glass', 'art/windows', 'art/lantern',
      'art/heroes/tiger', 'art/heroes/fox', 'art/heroes/bear', 'art/heroes/wolf', 'art/heroes/stag', 'art/heroes/lion', 'art/heroes/goat', 'art/heroes/dragon', 'art/heroes/hare',
      'art/monsters/skeleton', 'art/monsters/ghoul', 'art/monsters/cube', 'art/monsters/wraith', 'art/monsters/goblin', 'art/monsters/myconid', 'art/monsters/moth', 'art/monsters/spider', 'art/monsters/mimic',
      'art/monsters/imp', 'art/monsters/golem', 'art/monsters/hound', 'art/monsters/armor', 'art/monsters/frostmonk', 'art/monsters/gargoyle', 'art/monsters/frostspirit', 'art/monsters/mirror',
      'art/monsters/seraph', 'art/monsters/chorister', 'art/monsters/roseeye', 'art/monsters/goldknight', 'art/monsters/thorndancer', 'art/monsters/medusa', 'art/monsters/maneater', 'art/monsters/raven',
      'art/bosses/tombking', 'art/bosses/sporemother', 'art/bosses/glasssmith', 'art/bosses/abbot', 'art/bosses/vitrail', 'art/bosses/rosequeen',
      'art/props/kit', 'art/monsters/bonehand', 'art/monsters/coffinknight', 'art/monsters/fluter', 'art/monsters/taxman', 'art/props/chests', 'art/props/shrines', 'art/props/curios', 'art/props/npcs', 'art/props/traps',
      'art/props/tales1', 'art/props/tales2', 'art/props/tales3', 'art/props/sets1', 'art/props/sets2', 'art/props/sets3', 'art/props/tales4', 'art/props/tales5', 'art/props/spores', 'art/props/sporebed', 'art/props/roseend', 'art/props/halls', 'art/props/gates', 'art/props/woes'],
    gfx: ['gfx/gl', 'gfx/materials', 'gfx/world', 'gfx/anim', 'gfx/stage', 'gfx/reel', 'gfx/bruen', 'gfx/redraw', 'gfx/moves/rogue', 'gfx/moves/wizard', 'gfx/moves/cleric', 'gfx/moves/bard', 'gfx/moves/warlock', 'gfx/moves/paladin', 'gfx/moves/monk', 'gfx/moves/fighter', 'gfx/fx', 'gfx/scenery', 'gfx/arena', 'gfx/dungeon3d', 'gfx/battlefx', 'gfx/facets', 'gfx/shields', 'gfx/battle3d', 'gfx/loot', 'gfx/strikes', 'gfx/bonehand', 'gfx/stand', 'gfx/spores', 'gfx/cryptfolk', 'gfx/dice3d', 'gfx/trans'],
    content: ['content/biomes', 'content/status', 'content/dice', 'content/classes/_help', 'content/classes/a', 'content/classes/b', 'content/classes/c', 'content/items', 'content/traits', 'content/woes', 'content/relics', 'content/packs', 'content/monsters/_base', 'content/monsters/t1', 'content/monsters/t2', 'content/monsters/t3', 'content/monsters/bosses', 'content/monsters/affixes', 'content/monsters/groups', 'content/monsters/crypt', 'content/events/hazards', 'content/events/general', 'content/events/biome', 'content/events/packs', 'content/meta', 'content/banter', 'content/barks', 'content/glossary', 'content/news'],
    audio: ['audio/dsp', 'audio/samples', 'audio/foley', 'audio/sfx', 'audio/music', 'audio/tracks', 'audio/engine'],
    ui: ['ui/icons', 'ui/skin', 'ui/core', 'ui/parts', 'ui/polydie', 'ui/lit', 'ui/news', 'ui/app', 'ui/sanctum', 'ui/whitegarden', 'ui/hall', 'ui/title', 'ui/rose', 'ui/select', 'ui/codex', 'ui/cloud', 'ui/settings', 'ui/gloss', 'ui/help', 'ui/say', 'ui/tasks', 'ui/acting', 'ui/choice', 'ui/scene', 'ui/places', 'ui/ledger', 'ui/battle', 'ui/battlekeys', 'ui/ranks', 'ui/delve', 'ui/end'],
    /* 擴充包：最後載入，可以增加或覆寫任何內容。放一個檔案到 mods/，在這裡加一行『../mods/檔名』（用單引號）就會生效。
       寫法見 mods/example.js 與 docs/MODDING.md；還沒決定要不要加進來時，可以先用 dev.html?mods=example 試玩 */
    mods: []
  };
  if (root.location) for (const m of (new URLSearchParams(root.location.search).get('mods') || '').split(',')) if (/^[\w-]+$/.test(m)) F.mods.push('../mods/' + m);
  /* 依序載入（async=false 會保證執行順序），全部完成後呼叫 done */
  root.vitrailLoad = function (groups, base, done, step) {
    const L = [].concat(...groups.map(g => F[g] || []), groups.includes('content') ? F.mods : []); let k = 0; if (!L.length) return done && done();
    for (const f of L) { const s = document.createElement('script'); s.src = base + 'src/' + f + '.js'; s.async = false; s.onload = s.onerror = ev => { if (ev.type === 'error') console.error('載入失敗：' + f); k++; if (step) step(k / L.length); if (k === L.length && done) done(); }; document.head.appendChild(s); }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
