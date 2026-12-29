const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Game = require('../../assets/js/lote-game.js');

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
}

test('i18n has complete matching EN and PT keys', () => {
  const enKeys = Object.keys(Game.I18N.en).sort();
  const ptKeys = Object.keys(Game.I18N.pt).sort();
  assert.deepEqual(enKeys, ptKeys);
  for (const key of enKeys) {
    assert.ok(Game.I18N.en[key].length > 0, `Empty EN key: ${key}`);
    assert.ok(Game.I18N.pt[key].length > 0, `Empty PT key: ${key}`);
  }
  assert.equal(Game.t('albumProgress', 'en', { found: 3, total: 14 }), '3 of 14 cards collected');
  assert.equal(Game.t('albumProgress', 'pt', { found: 3, total: 14 }), '3 de 14 cartas coletadas');
});

test('all 14 nature cards have bilingual copy, rarity, and exist in _data/lote.csv', () => {
  assert.equal(Game.STICKERS.length, 14);
  const csvPath = path.join(__dirname, '../../_data/lote.csv');
  const csvText = fs.readFileSync(csvPath, 'utf8');
  const idsInCsv = new Set(
    csvText.split(/\r?\n/).slice(1).filter(Boolean).map((line) => line.split(',')[1])
  );
  const seen = new Set();
  for (const s of Game.STICKERS) {
    assert.ok(!seen.has(s.id), `Duplicate card id: ${s.id}`);
    seen.add(s.id);
    assert.ok(idsInCsv.has(s.csvId), `Card csvId missing in lote.csv: ${s.csvId}`);
    assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z), `Bad coords for ${s.id}`);
    assert.ok(['any', 'day', 'night'].includes(s.timeWindow));
    assert.ok([1, 2, 3].includes(s.rarity));
    for (const lang of ['en', 'pt']) {
      assert.ok(s.title[lang] && s.hint[lang] && s.fact[lang] && s.challenge[lang]);
    }
  }
  assert.ok(seen.has('giant-kale'), 'Should include giant kale card for Ant mode');
  assert.ok(seen.has('strawberry'), 'Should include strawberry patch card');
});

test('creatures start on Ghost and scale eye-height, near-plane, and pace realistically', () => {
  assert.equal(Game.CREATURES[0].id, 'ghost');
  const ant = Game.getCreature('ant');
  const cat = Game.getCreature('caterpillar');
  const toad = Game.getCreature('toad');
  const maya = Game.getCreature('maya');
  const bf = Game.getCreature('butterfly');
  const ghost = Game.getCreature('ghost');
  const toucan = Game.getCreature('toucan');

  assert.ok(ant.eyeHeightM < cat.eyeHeightM);
  assert.ok(cat.eyeHeightM < toad.eyeHeightM);
  assert.ok(toad.eyeHeightM < maya.eyeHeightM);
  assert.ok(maya.eyeHeightM < bf.eyeHeightM);
  assert.ok(bf.eyeHeightM < ghost.eyeHeightM);
  assert.ok(ghost.eyeHeightM < toucan.eyeHeightM);

  assert.ok(ant.speed < maya.speed && maya.speed < toucan.speed);
  assert.ok(ant.near < 0.02, 'Ant needs tiny near plane so kale leaves do not clip');
  assert.equal(ant.showKaleShortcut, true);
  assert.equal(ant.canClimb, true);
  assert.equal(cat.canClimb, true);
  assert.equal(ant.canJump, false);
  assert.equal(cat.canJump, false);
  assert.equal(maya.canClimb, false);
  assert.equal(bf.canFly, true);
  assert.equal(toucan.canFly, true);
  assert.equal(ghost.canFly, true);
  for (const c of Game.CREATURES) {
    if (c.canJump !== false) assert.ok(c.jumpVelocity > 0 && c.gravity > 0, `Missing jump physics for ${c.id}`);
    else assert.equal(c.jumpVelocity, 0, `Grounded insect ${c.id} must not jump`);
    assert.ok(c.name.en && c.name.pt && c.note.en && c.note.pt);
    assert.ok(c.heightLabel.en && c.heightLabel.pt && c.paceLabel.en && c.paceLabel.pt);
  }
});

test('timeline milestones span 2020 to 2035 with bilingual storytelling', () => {
  assert.equal(Game.TIMELINE_MILESTONES[0].year, 2020);
  assert.equal(Game.TIMELINE_MILESTONES[Game.TIMELINE_MILESTONES.length - 1].year, 2035);
  assert.equal(Game.getTimelineMilestone(2020).year, 2020);
  assert.equal(Game.getTimelineMilestone(2024).year, 2023);
  assert.equal(Game.getTimelineMilestone(2035).year, 2035);
  for (const ms of Game.TIMELINE_MILESTONES) {
    assert.ok(ms.title.en && ms.title.pt && ms.story.en && ms.story.pt);
  }
});

test('day/night window filtering activates nocturnal critters only at night', () => {
  const toad = Game.STICKERS.find((s) => s.id === 'cururu-toad');
  const toucan = Game.STICKERS.find((s) => s.id === 'toucan');
  const maya = Game.STICKERS.find((s) => s.id === 'maya');

  assert.equal(Game.isNightHour(10.5), false);
  assert.equal(Game.isNightHour(21.0), true);
  assert.equal(Game.isNightHour(3.5), true);

  assert.equal(Game.isStickerActiveNow(toad, 12.0), false);
  assert.equal(Game.isStickerActiveNow(toad, 21.0), true);
  assert.equal(Game.isStickerActiveNow(toucan, 12.0), true);
  assert.equal(Game.isStickerActiveNow(toucan, 21.0), false);
  assert.equal(Game.isStickerActiveNow(maya, 12.0), true);
  assert.equal(Game.isStickerActiveNow(maya, 21.0), true);
});

test('findNearbyStickers honors distance, live overrides, found list, and time of day', () => {
  const toad = Game.STICKERS.find((s) => s.id === 'cururu-toad');
  assert.equal(Game.findNearbyStickers({ x: toad.x, z: toad.z }, Game.STICKERS, [], 12.0).length, 0);
  const nightHits = Game.findNearbyStickers({ x: toad.x, z: toad.z }, Game.STICKERS, [], 21.5);
  assert.equal(nightHits[0].sticker.id, 'cururu-toad');
  assert.equal(Game.findNearbyStickers({ x: toad.x, z: toad.z }, Game.STICKERS, ['cururu-toad'], 21.5).length, 0);
  const live = { 'fauna-maya-border-collie': { x: 95.0, z: 32.0 } };
  const liveHits = Game.findNearbyStickers({ x: 95.5, z: 32.5 }, Game.STICKERS, [], 12.0, live);
  assert.equal(liveHits[0].sticker.id, 'maya');
});

test('computeCompassGuidance points straight ahead (0°), right (+90°), left (-90°)', () => {
  const ahead = Game.computeCompassGuidance({ x: 80, z: 20, yawRad: 0 }, { x: 80, z: 10 });
  assert.equal(ahead.distanceM, 10);
  assert.equal(Math.round(ahead.relDeg), 0);
  assert.equal(Math.round(Game.computeCompassGuidance({ x: 80, z: 20, yawRad: 0 }, { x: 90, z: 20 }).relDeg), 90);
  assert.equal(Math.round(Game.computeCompassGuidance({ x: 80, z: 20, yawRad: 0 }, { x: 70, z: 20 }).relDeg), -90);
  assert.equal(Game.describeDirection(0, 'en'), 'straight ahead');
  assert.equal(Game.describeDirection(90, 'pt'), 'à sua direita');
  assert.equal(Game.describeDirection(-90, 'en'), 'to your left');
  assert.equal(Game.describeDirection(175, 'pt'), 'atrás de você');
});

test('computeNextQuest prompts time flip when only opposite-time cards remain', () => {
  const onlyNightLeft = Game.STICKERS.filter((s) => s.timeWindow !== 'night').map((s) => s.id);
  const qDay = Game.computeNextQuest(onlyNightLeft, Game.STICKERS, 12.0, { x: 85, z: 20 });
  assert.equal(qDay.complete, false);
  assert.equal(qDay.needsTimeFlip, true);
  assert.equal(qDay.sticker.timeWindow, 'night');

  const qNight = Game.computeNextQuest(onlyNightLeft, Game.STICKERS, 21.0, { x: 85, z: 20 });
  assert.equal(qNight.complete, false);
  assert.equal(qNight.needsTimeFlip, false);

  const allIds = Game.STICKERS.map((s) => s.id);
  assert.equal(Game.computeNextQuest(allIds, Game.STICKERS, 12.0, { x: 85, z: 20 }).complete, true);
});

test('state persistence sanitizes invalid data and persists creatureId', () => {
  const storage = createMemoryStorage();
  storage.setItem(Game.STORAGE_KEY, '{not valid json');
  const recovered = Game.loadGameState(storage, 'pt');
  assert.equal(recovered.lang, 'pt');
  assert.equal(recovered.creatureId, 'explorer');
  assert.equal(recovered.thirdPerson, true);
  assert.equal(recovered.experienceMode, 'explorer');
  assert.deepEqual(recovered.foundIds, []);

  const u1 = Game.unlockSticker(recovered, 'giant-kale');
  assert.equal(u1.isNew, true);
  const u2 = Game.unlockSticker(u1.state, 'giant-kale');
  assert.equal(u2.isNew, false);
  assert.equal(Game.unlockSticker(u1.state, 'ghost-id').isNew, false);

  const asAnt = Game.setCreatureState(u1.state, 'ant');
  const enState = Game.setLang(asAnt, 'en');
  assert.equal(Game.saveGameState(storage, enState), true);
  const reloaded = Game.loadGameState(storage, 'pt');
  assert.equal(reloaded.lang, 'en');
  assert.equal(reloaded.creatureId, 'ant');
  assert.deepEqual(reloaded.foundIds, ['giant-kale']);

  const reset = Game.resetProgress(reloaded);
  assert.deepEqual(reset.foundIds, []);
  assert.equal(reset.creatureId, 'ant');
  assert.ok(Game.getRarityLabel(3, 'en').includes('★★★'));
});

test('custom seeds compute safe spot ahead, add/remove, and persist cleanly', () => {
  assert.equal(Game.SEED_TYPES.length, 5);
  for (const st of Game.SEED_TYPES) {
    assert.ok(st.emoji && st.name.en && st.name.pt);
  }
  const ahead = Game.computeSeedSpot({ x: 84, z: 22, yawRad: 0 }, 2.2);
  assert.equal(ahead.x, 84);
  assert.equal(ahead.z, 19.8);
  const clamped = Game.computeSeedSpot({ x: 118, z: 1, yawRad: 0 }, 5);
  assert.ok(clamped.x <= 112 && clamped.z >= 4);

  const storage = createMemoryStorage();
  const s0 = Game.createInitialState('en');
  const added = Game.addCustomSeed(s0, 'sunflower', { x: 84, z: 22, yawRad: 0 }, 2026, 'pt');
  assert.equal(added.state.customSeeds.length, 1);
  assert.equal(added.seed.kind, 'sunflower');
  assert.equal(added.seed.plantedYear, 2026);
  assert.equal(Game.saveGameState(storage, added.state), true);
  const reloaded = Game.loadGameState(storage, 'en');
  assert.equal(reloaded.customSeeds.length, 1);
  assert.equal(reloaded.customSeeds[0].kind, 'sunflower');

  const removed = Game.removeCustomSeed(reloaded, reloaded.customSeeds[0].id);
  assert.equal(removed.customSeeds.length, 0);
});

test('tile dome geodesic roof stages clamp 0..4 and persist cleanly', () => {
  assert.equal(Game.TILE_DOME_STAGES.length, 4);
  for (const st of Game.TILE_DOME_STAGES) {
    assert.ok(st.emoji && st.name.en && st.name.pt);
  }
  const storage = createMemoryStorage();
  const s0 = Game.createInitialState('pt');
  assert.equal(s0.tileDomeRoofStage, 0);
  const s3 = Game.setTileDomeRoofStage(s0, 3);
  assert.equal(s3.tileDomeRoofStage, 3);
  const sMax = Game.setTileDomeRoofStage(s0, 99);
  assert.equal(sMax.tileDomeRoofStage, 4);
  const sMin = Game.setTileDomeRoofStage(s0, -5);
  assert.equal(sMin.tileDomeRoofStage, 0);
  assert.equal(Game.saveGameState(storage, s3), true);
  assert.equal(Game.loadGameState(storage, 'en').tileDomeRoofStage, 3);
});

test('createToyAudio exposes drum note and melody playback safely in Node', () => {
  const audio = Game.createToyAudio();
  assert.equal(typeof audio.playDrumNote, 'function');
  assert.equal(typeof audio.playDrumMelody, 'function');
  assert.doesNotThrow(() => audio.playDrumNote(0));
  assert.doesNotThrow(() => audio.playDrumMelody([0, 2, 3, 4], 0.24));
});

test('bee and butterfly can fly and pollinate real blooms from _data/lote.csv', () => {
  const bee = Game.getCreature('bee');
  const butterfly = Game.getCreature('butterfly');
  assert.equal(bee.id, 'bee');
  assert.equal(bee.canFly, true);
  assert.equal(bee.canPollinate, true);
  assert.equal(butterfly.canFly, true);
  assert.equal(butterfly.canPollinate, true);

  const csvText = fs.readFileSync(path.join(__dirname, '..', '..', '_data', 'lote.csv'), 'utf8');
  assert.ok(Game.POLLINATION_FLOWERS.length >= 5);
  for (const fl of Game.POLLINATION_FLOWERS) {
    assert.ok(fl.name.en && fl.name.pt && Number.isFinite(fl.x) && Number.isFinite(fl.z));
    assert.ok(csvText.includes(`,${fl.id},`), `Flower id missing in _data/lote.csv: ${fl.id}`);
  }
});

test('mosaic treasure hunt has 5 motifs and persists mosaicFoundIds and pollinations cleanly', () => {
  assert.equal(Game.MOSAIC_HUNT.length, 5);
  const ids = Game.MOSAIC_HUNT.map((m) => m.id);
  assert.deepEqual(ids, ['butterfly', 'mushroom', 'cactus', 'serpent', 'cat']);
  for (const m of Game.MOSAIC_HUNT) {
    assert.ok(m.name.en && m.name.pt && m.emoji && Number.isFinite(m.x) && Number.isFinite(m.z));
  }

  const storage = createMemoryStorage();
  const s0 = Game.createInitialState('pt');
  const s1 = Object.assign({}, s0, { mosaicFoundIds: ['butterfly', 'cat'], pollinations: 4 });
  assert.equal(Game.saveGameState(storage, s1), true);
  const reloaded = Game.loadGameState(storage, 'en');
  assert.deepEqual(reloaded.mosaicFoundIds, ['butterfly', 'cat']);
  assert.equal(reloaded.pollinations, 4);

  storage.setItem(Game.STORAGE_KEY, JSON.stringify({ mosaicFoundIds: ['cat', 'fake', 'cat'], pollinations: -2 }));
  const sanitized = Game.loadGameState(storage, 'pt');
  assert.deepEqual(sanitized.mosaicFoundIds, ['cat']);
  assert.equal(sanitized.pollinations, 0);
});

test('sunset high-altitude quest unlocks real drone photo strictly for butterfly at sunset + 15m/5m auto clock', () => {
  assert.equal(Game.SUNSET_PHOTO_URL, '/images/lote/sunset-drone-paraiso.jpg');
  assert.ok(fs.existsSync(path.join(__dirname, '../../images/lote/sunset-drone-paraiso.jpg')));
  assert.deepEqual(Game.SUNSET_FLYERS, ['butterfly']);
  assert.ok(Game.SUNSET_ALTITUDE_M >= 8);

  assert.equal(Game.isSunsetHour(19.45, 19.45), true);
  assert.equal(Game.isSunsetHour(19.0, 19.45), true);
  assert.equal(Game.isSunsetHour(12.5, 19.45), false);
  assert.equal(Game.isSunsetHour(22.0, 19.45), false);
  assert.equal(Game.isSunsetHour(17.85, 17.83), true, 'Tracks winter sunset hour dynamically');

  assert.equal(Game.canUnlockSunsetPhoto('butterfly', 9.0, 19.45, 19.45), true);
  assert.equal(Game.canUnlockSunsetPhoto('toucan', 9.0, 19.45, 19.45), false, 'Strictly requires Butterfly');
  assert.equal(Game.canUnlockSunsetPhoto('bee', 10.2, 19.6, 19.45), false, 'Strictly requires Butterfly');
  assert.equal(Game.canUnlockSunsetPhoto('maya', 12.0, 19.45, 19.45), false, 'Ground creature cannot unlock');
  assert.equal(Game.canUnlockSunsetPhoto('butterfly', 4.0, 19.45, 19.45), false, 'Must fly high');
  assert.equal(Game.canUnlockSunsetPhoto('butterfly', 12.0, 12.0, 19.45), false, 'Must be sunset window');

  // Natural 15-min Day -> 5-min Sunset -> Night clock
  assert.equal(Game.AUTO_DAY_MS, 15 * 60 * 1000);
  assert.equal(Game.AUTO_SUNSET_MS, 5 * 60 * 1000);
  assert.equal(Game.computeAutoSunHour(0, 19.45).phase, 'day');
  assert.equal(Game.computeAutoSunHour(14 * 60 * 1000, 19.45).phase, 'day');
  assert.equal(Game.computeAutoSunHour(15 * 60 * 1000, 19.45).phase, 'sunset');
  assert.equal(Game.computeAutoSunHour(19 * 60 * 1000, 19.45).phase, 'sunset');
  assert.equal(Game.computeAutoSunHour(20 * 60 * 1000, 19.45).phase, 'night');

  // Analytics helper safely no-ops offline / in Node
  assert.doesNotThrow(() => Game.trackEvent('test_event', { ok: true }));

  const storage = createMemoryStorage();
  const s0 = Game.createInitialState('en');
  assert.equal(s0.sunsetPhotoUnlocked, false);
  assert.equal(s0.thirdPerson, true);
  assert.equal(s0.creatureId, 'explorer');
  assert.equal(s0.experienceMode, 'explorer');
  const s1 = Object.assign({}, s0, { sunsetPhotoUnlocked: true, thirdPerson: false, experienceMode: 'astronomer' });
  assert.equal(Game.saveGameState(storage, s1), true);
  const rel = Game.loadGameState(storage, 'pt');
  assert.equal(rel.sunsetPhotoUnlocked, true);
  assert.equal(rel.thirdPerson, false);
  assert.equal(rel.experienceMode, 'astronomer');
});

test('LoteBioEdu covers 33 real _data/lote.csv species, 6 eco roles, 14 card quizzes, and rank rewards', () => {
  const BioEdu = require('../../assets/js/lote-bio-edu.js');
  const csvText = fs.readFileSync(path.join(__dirname, '..', '..', '_data', 'lote.csv'), 'utf8');

  assert.equal(BioEdu.ROLE_ORDER.length, 6);
  for (const rid of BioEdu.ROLE_ORDER) {
    const role = BioEdu.getRole(rid);
    assert.ok(role.emoji && role.label.en && role.label.pt && role.summary.en && role.summary.pt);
  }

  assert.equal(BioEdu.BIO_GUIDE.length, 33);
  for (const entry of BioEdu.BIO_GUIDE) {
    assert.ok(csvText.includes(`,${entry.csvId},`), `BIO_GUIDE csvId missing in _data/lote.csv: ${entry.csvId}`);
    assert.ok(BioEdu.ECO_ROLES[entry.role], `Invalid role on ${entry.csvId}`);
    assert.ok(entry.name.en && entry.name.pt && entry.superpower.en && entry.superpower.pt);
    assert.ok(entry.curiosity.en && entry.curiosity.pt && entry.gardenTip.en && entry.gardenTip.pt);
    assert.ok(Number.isFinite(entry.x) && Number.isFinite(entry.z));
  }

  for (const sticker of Game.STICKERS) {
    const q = BioEdu.getQuizForCard(sticker.id);
    assert.ok(q, `Missing quiz for sticker: ${sticker.id}`);
    assert.equal(q.options.length, 3);
    assert.ok(q.answerIdx >= 0 && q.answerIdx < 3);
    assert.ok(q.q.en && q.q.pt && q.explain.en && q.explain.pt);
  }

  assert.ok(BioEdu.POLLINATION_TIPS.length >= 4);
  assert.ok(BioEdu.BERRY_FACTS.length >= 3);
  assert.ok(BioEdu.pickMayaTip(false, 1).en && BioEdu.pickMayaTip(true, 1).pt);

  const s0 = Game.createInitialState('pt');
  const st1 = Game.markBioStudied(s0, 'louva-a-deus');
  assert.equal(st1.isNew, true);
  assert.equal(st1.state.natureStars, 1);
  assert.equal(Game.markBioStudied(st1.state, 'louva-a-deus').isNew, false);

  const q1 = Game.markQuizSolved(st1.state, 'bee');
  assert.equal(q1.isNew, true);
  assert.equal(q1.state.natureStars, 3);
  assert.equal(Game.markQuizSolved(q1.state, 'bee').isNew, false);

  const rank = BioEdu.getExplorerRank(15);
  assert.equal(rank.current.title.en, 'Friend of Bugs');

  const storage = createMemoryStorage();
  assert.equal(Game.saveGameState(storage, q1.state), true);
  const reloaded = Game.loadGameState(storage, 'en');
  assert.deepEqual(reloaded.bioStudiedIds, ['louva-a-deus']);
  assert.deepEqual(reloaded.quizzesSolvedIds, ['bee']);
  assert.equal(reloaded.natureStars, 3);
});

test('real-time clock (10s = 15min), tighter discovery radius, achievements, winter stars & stage links', () => {
  assert.equal(Game.GAME_MINUTES_PER_10_SEC, 15);
  assert.equal(Game.advanceClockHour(10.0, 10), 10.25);
  assert.ok(Math.abs(Game.advanceClockHour(23.8, 10) - 0.05) < 1e-6);
  assert.equal(Game.formatGameClock(10.5), '10:30');
  assert.equal(Game.formatGameClock(19.25), '19:15');
  assert.ok(Game.DISCOVERY_RADIUS_M <= 3.5);
  assert.ok(Game.STAGE_LINKS.length >= 10);
  assert.ok(Game.STAGE_LINKS.some((s) => s.id === 'mandalas'));
  assert.ok(Game.STAGE_LINKS.some((s) => s.id === 'mandala-3d'));
  assert.ok(Game.STAGE_LINKS.some((s) => s.id === 'waimiri-labyrinth'));
  assert.ok(!Game.STAGE_LINKS.some((s) => s.id === 'mandala-islands'), 'Removed modal-trapped 2D island link');
  assert.ok(Game.STAGE_LINKS.some((s) => s.id === 'yoga-bambu'));
  assert.ok(Game.STAGE_LINKS.some((s) => s.id === 'winter-stars'));
  assert.ok(Game.ACHIEVEMENTS.length >= 8);

  const s0 = Game.createInitialState('pt');
  assert.equal(Game.isWinterStarsUnlocked(s0), false);
  assert.ok(Game.getCreatureLockReason('bee', s0, 12.0));
  assert.equal(Game.getCreatureLockReason('ant', s0, 12.0), null);
  assert.equal(Game.getCreatureLockReason('butterfly', s0, 12.0), null);
  assert.equal(Game.getCreatureLockReason('maya', s0, 12.0), null);

  const advanced = Object.assign({}, s0, {
    foundIds: ['maya', 'giant-kale', 'strawberry', 'dome', 'starfruit'],
    pollinations: 2,
    mosaicFoundIds: ['butterfly', 'cat', 'cactus'],
    sunsetPhotoUnlocked: true,
    bioStudiedIds: ['a', 'b', 'c', 'd', 'e']
  });
  assert.ok(Game.computeUnlockedAchievements(advanced).length >= 5);
  assert.equal(Game.isWinterStarsUnlocked(advanced), true);
  assert.equal(Game.getCreatureLockReason('toucan', advanced, 12.0), null);
});

test('3D Mandala turntable gallery exists on disk and starts in survival then alternates to island jump', () => {
  assert.ok(Game.MANDALA_GALLERY.length >= 10);
  for (const file of Game.MANDALA_GALLERY) {
    const p = path.join(__dirname, '../../images/mandalas/mini', file);
    assert.ok(fs.existsSync(p), `Missing real mandala PNG: ${p}`);
  }
  const st0 = Game.createMandalaChallengeState({ bestScore: 120, rng: () => 0.2 });
  assert.equal(st0.mode, 'survival');
  assert.equal(st0.autoAlternate, true);
  assert.equal(st0.lives, 3);
  assert.equal(st0.bestScore, 120);

  // Turntable rotates & sprouts forward over time
  const px = Game.MANDALA_ARENA.x + 2.0;
  const pz = Game.MANDALA_ARENA.z;
  let st = Object.assign({}, st0, { waveAngleRad: Math.PI * 2 - 0.08 });
  const hitRes = Game.stepMandalaChallenge(st, { x: px, z: pz, jumpY: 0 }, 0.08);
  assert.equal(hitRes.state.lives, 2, 'Grounded player hit by wave loses 1 life');
  assert.ok(hitRes.state.turntableAngleRad > 0, 'Turntable must spin continuously');
  assert.ok(hitRes.state.sproutProgress > 0, 'Mandala must sprout out of ground');

  // Jumping cleanly over the sweeping wave scores points & builds combo
  const dodgeStart = Object.assign({}, st0, { waveAngleRad: Math.PI * 2 - 0.08 });
  const dodgeRes = Game.stepMandalaChallenge(dodgeStart, { x: px, z: pz, jumpY: 0.45 }, 0.08);
  assert.equal(dodgeRes.state.lives, 3, 'Jumping player dodges wave safely');
  assert.ok(dodgeRes.state.score > 0 && dodgeRes.state.combo === 1);

  // Completing survival round automatically alternates to trail (island jump) mode
  const almostClear = Object.assign({}, st0, { roundElapsedSec: st0.roundDurationSec - 0.02 });
  const altRes = Game.stepMandalaChallenge(almostClear, { x: Game.MANDALA_ARENA.x, z: Game.MANDALA_ARENA.z, jumpY: 0, rng: () => 0.3 }, 0.05);
  assert.equal(altRes.state.mode, 'trail');
  assert.equal(altRes.state.round, 2);

  // Completing trail goal automatically alternates back to faster survival round
  const trailNearEnd = Object.assign({}, altRes.state, { trailHits: altRes.state.trailGoal - 1, turntableAngleRad: 0 });
  const tAng = ((trailNearEnd.targetPetalIdx + 0.5) / Game.MANDALA_ARENA.petalCount) * Math.PI * 2;
  const tx = Game.MANDALA_ARENA.x + Math.cos(tAng) * 2.0;
  const tz = Game.MANDALA_ARENA.z + Math.sin(tAng) * 2.0;
  const backRes = Game.stepMandalaChallenge(trailNearEnd, { x: tx, z: tz, jumpY: 0 }, 0.01);
  assert.equal(backRes.state.mode, 'survival');
  assert.equal(backRes.state.round, 3);
  assert.ok(backRes.state.waveSpeedRadPerSec > st0.waveSpeedRadPerSec, 'Survival wave gets faster each cycle');

  // Best score persists in localStorage state
  const mem = createMemoryStorage();
  const saved = Object.assign({}, Game.createInitialState('pt'), { mandalaBestScore: 245 });
  assert.equal(Game.saveGameState(mem, saved), true);
  assert.equal(Game.loadGameState(mem, 'pt').mandalaBestScore, 245);
});

test('Explorador Mirim is a unisex child (<1m), unlocked from start, with 5 persistent outfits', () => {
  const maya = Game.getCreature('maya');
  const explorer = Game.getCreature('explorer');
  const bee = Game.getCreature('bee');
  assert.equal(explorer.id, 'explorer');
  assert.ok(explorer.eyeHeightM > maya.eyeHeightM && explorer.eyeHeightM < 1.0, 'Child eye-height must sit between Maya and 1m');
  assert.ok(explorer.eyeHeightM < bee.eyeHeightM, 'Child eye-height must be below flying bee');
  assert.equal(explorer.canFly, false);
  assert.equal(explorer.canClimb, false);
  assert.equal(Game.getCreatureLockReason('explorer', Game.createInitialState('pt'), 12.0), null);

  assert.ok(Array.isArray(Game.EXPLORER_OUTFITS) && Game.EXPLORER_OUTFITS.length >= 7);
  const outfitIds = Game.EXPLORER_OUTFITS.map((o) => o.id);
  assert.ok(outfitIds.includes('bear-jacket'), 'Must include bear-jacket default');
  assert.ok(outfitIds.includes('scout'), 'Must include scout mode');
  assert.ok(outfitIds.includes('crochet-bear'), 'Must include crochet-bear outfit');
  assert.ok(outfitIds.includes('red-jacket'), 'Must include red-jacket homestead outfit');
  assert.ok(outfitIds.includes('builder'), 'Must include builder outfit');
  assert.ok(outfitIds.includes('helmet-stripes'), 'Must include helmet-stripes outfit');
  for (const o of Game.EXPLORER_OUTFITS) {
    assert.ok(o.name.en && o.name.pt && o.desc.en && o.desc.pt && o.emoji, `Incomplete outfit ${o.id}`);
  }

  // Fallback & persistence sanitization
  assert.equal(Game.getExplorerOutfit('nonexistent').id, 'bear-jacket');
  const mem = createMemoryStorage();
  const s1 = Game.setExplorerOutfitState(Game.setCreatureState(Game.createInitialState('pt'), 'explorer'), 'scout');
  assert.equal(Game.saveGameState(mem, s1), true);
  const reloaded = Game.loadGameState(mem, 'pt');
  assert.equal(reloaded.creatureId, 'explorer');
  assert.equal(reloaded.explorerOutfit, 'scout');

  // Corrupt outfit sanitizes back to bear-jacket
  mem.setItem('paradise_explorer_state_v1', JSON.stringify({ creatureId: 'explorer', explorerOutfit: 'invalid-outfit' }));
  assert.equal(Game.loadGameState(mem, 'pt').explorerOutfit, 'bear-jacket');
});

test('Sequential Mandala Phases 1->2->3 enforce lava gaps, cylinder speed time bonuses, and progressive unlock', () => {
  const st0 = Game.createMandalaChallengeState({ rng: () => 0.25 });
  assert.equal(st0.stagePhase, 1);
  assert.equal(st0.tutorialCuesLeft, 3);

  // Standing on a molten lava groove past 0.95s in Phase 1 triggers lava damage when grounded
  const lavaHit = Game.stepMandalaChallenge(
    Object.assign({}, st0, { roundElapsedSec: 1.5, lavaExposureSec: 0.92 }),
    { x: Game.MANDALA_ARENA.x, z: Game.MANDALA_ARENA.z + 1.6, jumpY: 0, onLavaGap: true },
    0.06
  );
  assert.ok(lavaHit.events.some((e) => e.type === 'lava'));
  assert.equal(lavaHit.state.lives, 2);

  // Clearing Phase 1 unlocks Phase 2 (Timed 3D Cylinder Jump with Speed Bonus)
  const p1Clear = Game.stepMandalaChallenge(
    Object.assign({}, st0, { roundElapsedSec: st0.roundDurationSec - 0.01 }),
    { x: Game.MANDALA_ARENA.x, z: Game.MANDALA_ARENA.z, jumpY: 0.2, rng: () => 0.4 },
    0.05
  );
  assert.equal(p1Clear.state.stagePhase, 2);
  assert.equal(p1Clear.state.mode, 'trail');
  assert.ok(p1Clear.state.targetTimeLeft > 4.0);

  // Fast landing on target cylinder awards speed time bonus points
  const tAng = ((p1Clear.state.targetPetalIdx + 0.5) / Game.MANDALA_ARENA.petalCount) * Math.PI * 2;
  const tx = Game.MANDALA_ARENA.x + Math.cos(tAng) * 2.0;
  const tz = Game.MANDALA_ARENA.z + Math.sin(tAng) * 2.0;
  const fastHit = Game.stepMandalaChallenge(
    Object.assign({}, p1Clear.state, { turntableAngleRad: 0 }),
    { x: tx, z: tz, jumpY: 0, rng: () => 0.6 },
    0.01
  );
  const hitEv = fastHit.events.find((e) => e.type === 'petal_hit');
  assert.ok(hitEv && hitEv.speedBonus > 40, 'Fast cylinder reach must grant speed bonus');

  // Clearing Phase 2 advances to Phase 3 (Faster Laser Parkour)
  const p2Clear = Game.stepMandalaChallenge(
    Object.assign({}, p1Clear.state, { trailHits: p1Clear.state.trailGoal - 1, turntableAngleRad: 0 }),
    { x: tx, z: tz, jumpY: 0, rng: () => 0.1 },
    0.01
  );
  assert.equal(p2Clear.state.stagePhase, 3);
  assert.equal(p2Clear.state.mode, 'survival');
  assert.ok(p2Clear.state.waveSpeedRadPerSec > st0.waveSpeedRadPerSec);
});

test('Ateliê Slit Drum Memory game (Flashlight/Simon) grows sequence progressively and detects mistakes', () => {
  const seqRng = () => 0.55; // floor(0.55 * 4) = 2
  let mem = Game.createDrumMemoryState({ bestLevel: 1, rng: seqRng });
  assert.equal(mem.level, 1);
  assert.deepEqual(mem.sequence, [2]);
  mem.phase = 'input';

  // Correct 1st note advances to Level 2 (2 notes)
  const r1 = Game.advanceDrumMemoryInput(mem, 2, () => 0.8); // floor(0.8 * 4) = 3
  assert.equal(r1.event, 'level_up');
  assert.equal(r1.state.level, 2);
  assert.deepEqual(r1.state.sequence, [2, 3]);
  assert.equal(r1.state.bestLevel, 2);

  // Level 2 partial input then wrong note flags failure with expected tongue
  const s2 = Object.assign({}, r1.state, { phase: 'input' });
  const r2a = Game.advanceDrumMemoryInput(s2, 2);
  assert.equal(r2a.event, 'step_ok');
  const r2b = Game.advanceDrumMemoryInput(r2a.state, 0);
  assert.equal(r2b.event, 'wrong');
  assert.equal(r2b.expected, 3);
  assert.equal(r2b.state.phase, 'failed');
});

test('Experience modes cover Explorer, Naturalist, Astronomer, Gamer, and Builder and Kid sit-stairs pose has unique code 17', () => {
  const Motion = require('../../assets/js/lote-motion.js');
  const modeIds = Game.EXPERIENCE_MODES.map((m) => m.id);
  assert.deepEqual(modeIds, ['explorer', 'naturalist', 'astronomer', 'gamer', 'builder']);
  assert.equal(Game.getExperienceMode('unknown').id, 'explorer');
  const sNext = Game.setExperienceModeState(Game.createInitialState('pt'), 'naturalist');
  assert.equal(sNext.experienceMode, 'naturalist');
  const sitStairs = Motion.getActionMeta('sit-stairs');
  assert.ok(sitStairs, 'sit-stairs action must exist');
  assert.equal(sitStairs.code, 17);
  assert.ok(!Motion.KID_IDLE_CYCLE.includes('sit-stairs'), 'sit-stairs must not randomly fire while standing on grass');
});

test('Chill 8-Bit Brazilian & MPB styles and Phase 1-3 color shades adapt across Mandala phases and circadian sun hours', () => {
  assert.deepEqual(
    Game.MPB_8BIT_STYLES.map((s) => s.id),
    ['bossa-sol', 'mpb-esquina', 'samba-astral']
  );
  for (const style of Game.MPB_8BIT_STYLES) {
    assert.ok(style.bpm >= 70 && style.bpm <= 92, `Style ${style.id} must stay chill`);
    assert.equal(style.chords.length, 8);
    assert.equal(style.bassSteps.length, 16);
    assert.equal(style.compSteps.length, 16);
    assert.equal(style.melodyBars.length, 8);
    assert.ok(style.name.en && style.name.pt && style.subtitle.en && style.subtitle.pt);
  }

  // Auto phase & circadian resolution
  assert.equal(Game.resolveChillBgmStyle('auto', { phaseNum: 1 }).id, 'bossa-sol');
  assert.equal(Game.resolveChillBgmStyle('auto', { phaseNum: 2 }).id, 'mpb-esquina');
  assert.equal(Game.resolveChillBgmStyle('auto', { phaseNum: 3 }).id, 'samba-astral');
  assert.equal(Game.resolveChillBgmStyle('auto', { sunHour: 11.0, sunsetHour: 19.45 }).id, 'bossa-sol');
  assert.equal(Game.resolveChillBgmStyle('auto', { sunHour: 19.3, sunsetHour: 19.45 }).id, 'mpb-esquina');
  assert.equal(Game.resolveChillBgmStyle('auto', { sunHour: 22.0, sunsetHour: 19.45 }).id, 'samba-astral');
  assert.equal(Game.resolveChillBgmStyle('mpb-esquina', { phaseNum: 1 }).id, 'mpb-esquina');

  // Distinct phase shade palettes & directional 3D chiaroscuro facet shading across Phases 1, 2, and 3
  const p1 = Game.getMandalaPhaseShade(1);
  const p2 = Game.getMandalaPhaseShade(2);
  const p3 = Game.getMandalaPhaseShade(3);
  assert.notEqual(p1.discInner, p2.discInner);
  assert.notEqual(p2.discInner, p3.discInner);
  assert.notEqual(p1.rimPrimary, p2.rimPrimary);
  assert.notEqual(p2.rimPrimary, p3.rimPrimary);

  const sampleIsland = { r: 220, g: 130, b: 60 };
  const facetLit = Game.computePhaseIslandShades(sampleIsland, 1, 6, 10, 0.5, false);
  const facetShadow = Game.computePhaseIslandShades(sampleIsland, 1, 1, 10, 0.5, false);
  assert.notEqual(facetLit.facetColor, facetShadow.facetColor, 'Opposite 3D cylinder facets must have distinct chiaroscuro shading');
  const p1Top = Game.computePhaseIslandShades(sampleIsland, 1, 0, 10, 0, false).topColor;
  const p2Top = Game.computePhaseIslandShades(sampleIsland, 2, 0, 10, 0, false).topColor;
  const p3Top = Game.computePhaseIslandShades(sampleIsland, 3, 0, 10, 0, false).topColor;
  assert.notEqual(p1Top, p2Top);
  assert.notEqual(p2Top, p3Top);

  // Node-safe createToyAudio lifecycle + state persistence
  const audio = Game.createToyAudio();
  assert.equal(audio.isChillBgmPlaying(), false);
  assert.equal(audio.startChillBgm(1), true);
  assert.equal(audio.isChillBgmPlaying(), true);
  assert.equal(audio.getChillBgmStyle(), 'bossa-sol');
  assert.equal(audio.setChillBgmPhase(2), 'mpb-esquina');
  assert.equal(audio.cycleChillBgmStyle(), 'samba-astral');
  const pulse = audio.getChillBeatPulse(Date.now() + 200);
  assert.ok(pulse >= 0 && pulse <= 1);
  audio.setEnabled(false);
  assert.equal(audio.isChillBgmPlaying(), false);

  const mem = createMemoryStorage();
  Game.saveGameState(mem, Object.assign(Game.createInitialState('pt'), {
    chillBgmArenaEnabled: false,
    chillBgmLotEnabled: true,
    chillBgmStylePref: 'mpb-esquina'
  }));
  const loaded = Game.loadGameState(mem, 'pt');
  assert.equal(loaded.chillBgmArenaEnabled, false);
  assert.equal(loaded.chillBgmLotEnabled, true);
  assert.equal(loaded.chillBgmStylePref, 'mpb-esquina');
});

test('Waimiri Atroari 3-Phase Labyrinth reuses WeavingPatterns (weri-bixi, nana-bixi, weri-nahpy concentric rx=1), enforces black walls & white paths from top-left to bottom-right flag, and links app URLs', () => {
  assert.deepEqual(
    Game.WAIMIRI_LABYRINTH_LEVELS.map((l) => l.patternId),
    ['weri-bixi', 'nana-bixi', 'weri-nahpy']
  );
  assert.equal(Game.WAIMIRI_LABYRINTH_LEVELS[0].appUrl, '/waimiri-atroari-patterns/?p=weri-bixi&tab=unroll');
  assert.equal(Game.WAIMIRI_LABYRINTH_LEVELS[1].appUrl, '/waimiri-atroari-patterns/?p=nana-bixi&tab=unroll');
  assert.equal(Game.WAIMIRI_LABYRINTH_LEVELS[2].appUrl, '/waimiri-atroari-patterns/?p=weri-nahpy&tab=unroll&umode=concentric&rx=1');

  for (const lv of [1, 2, 3]) {
    const data = Game.buildWaimiriLabyrinthLevel(lv);
    assert.ok(data.rows >= 30 && data.cols >= 30, `Level ${lv} should build expanded tapestry`);
    // Start must be on white (0) in top-left quadrant; Flag must be on white (0) in bottom-right quadrant
    assert.equal(data.grid[data.start.r][data.start.c], 0);
    assert.equal(data.grid[data.flag.r][data.flag.c], 0);
    assert.ok(data.start.r < data.rows * 0.25 && data.start.c < data.cols * 0.30, `Level ${lv} start must be top-left`);
    assert.ok(data.flag.r > data.rows * 0.70 && data.flag.c > data.cols * 0.60, `Level ${lv} flag must be bottom-right`);

    const path = Game.findLabyrinthShortestPath(data, data.start.r, data.start.c, data.flag.r, data.flag.c);
    assert.ok(path.length > 40, `Level ${lv} must have a non-trivial walkable path`);

    // Stepping into top row black border (row 0 = 1) must be blocked as a wall
    let st = Game.createWaimiriLabyrinthState(lv);
    if (st.r === 1 && data.grid[0][st.c] === 1) {
      const blocked = Game.stepWaimiriLabyrinthMove(st, -1, 0);
      assert.equal(blocked.moved, false);
      assert.equal(blocked.hitWall, true);
      assert.equal(blocked.state.r, st.r);
    }

    // Walk the entire shortest white path and confirm Miniature Kid reaches the bottom-right Flag!
    for (let i = 1; i < path.length; i++) {
      const stepRes = Game.stepWaimiriLabyrinthMove(st, path[i].r - st.r, path[i].c - st.c);
      assert.equal(stepRes.moved, true, `Level ${lv} step ${i} must walk cleanly along white path`);
      st = stepRes.state;
    }
    assert.equal(st.won, true, `Level ${lv} must win upon reaching bottom-right flag`);
    assert.equal(st.steps, path.length - 1);
  }
});

test('Voice feedback drawer exports all entries in one JSON, unlocks Clear All only after download, and omits per-item export buttons', () => {
  const gameSrc = fs.readFileSync(path.resolve(__dirname, '../../assets/js/lote-game.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.resolve(__dirname, '../../assets/css/lote-game.css'), 'utf8');
  assert.ok(gameSrc.includes('function clearAllFeedbackEntries()'), 'Must provide clearAllFeedbackEntries IndexedDB helper');
  assert.ok(gameSrc.includes('function buildFeedbackBundle(entries)'), 'Must package all saved entries into one JSON bundle');
  assert.ok(gameSrc.includes('function exportAllFeedbackBundle()'), 'Must provide single-JSON batch export action');
  assert.ok(gameSrc.includes('getFeedbackBatchKey(feedbackEntries)'), 'Must track exported batch IDs so new items re-lock Clear All');
  assert.ok(gameSrc.includes("Baixar todos (JSON · '"), 'Bulk export button must show entry count in PT');
  assert.ok(gameSrc.includes("Limpar todos"), 'Bulk clear button must appear in Saved tab');
  assert.ok(gameSrc.includes('feedbackConfirmClear'), 'Clearing all feedback must use inline confirmation');
  assert.ok(gameSrc.includes('clearAllBtn.disabled = !canClearAll;'), 'Clear All button must stay disabled until JSON bundle is downloaded (property, not string attr)');
  assert.ok(!gameSrc.includes("'⬇ Áudio'"), 'Individual audio export button must be removed');
  assert.ok(!gameSrc.includes("'⬇ JSON'"), 'Individual JSON export button must be removed');
  assert.ok(gameSrc.includes("'Ouvir'") && gameSrc.includes("'Remover'"), 'Individual feedback items must keep Listen and Remove actions');
  assert.ok(cssSrc.includes('.pg-feedback-bulkbar'), 'Feedback CSS must style bulk export/clear toolbar');
});
