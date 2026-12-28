import test from 'node:test';
import assert from 'node:assert/strict';
import { rankAccents } from './blend-pick.mjs';

test('ranks only unused ground textures allowed for theme by brightness and scale fit', () => {
  const pairs = { textures: {
    'snow.tga': { brightness: 200, scale: [1], allowed: ['snow'] },
    'rock.tga': { brightness: 100, scale: [1], allowed: ['snow'] },
    'good.tga': { brightness: 150, scale: [1], allowed: ['snow'] },
    'bad-scale.tga': { brightness: 150, scale: [3], allowed: ['snow'] },
    'wrong-theme.tga': { brightness: 150, scale: [1], allowed: ['desert'] },
  } };
  const meta = Object.fromEntries(['good.tga', 'bad-scale.tga', 'wrong-theme.tga'].map((t) => [t, { db: { allowed: ['snow'] }, bridge: { game_uses: ['ground'], avoid: [] } }]));
  meta['wrong-theme.tga'].db.allowed = ['desert'];
  const got = rankAccents({ design: { theme: 'snow', terrain: { layers: { ground: 'snow.tga', rock: 'rock.tga' } } }, pairs, meta });
  assert.deepEqual(got.proposals.map((p) => p.texture), ['good.tga', 'bad-scale.tga']);
  assert.match(got.proposals[0].reason, /brightness 150\.0/);
  assert.match(got.proposals[1].reason, /scale/);
});
