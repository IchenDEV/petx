import test from 'node:test';
import assert from 'node:assert/strict';
import {
  codexPetLookDirections,
  codexPetV2Atlas,
  defaultCodexPetAnimations,
  getCodexPetAtlas,
  getCodexPetCssText,
  getCodexPetFrame,
  getCodexPetStyleVars,
  resolveCodexPetLookDirection,
  resolvePetSpritesheet,
} from '@petx/core';

test('default animation rows match the Codex pet atlas', () => {
  assert.equal(defaultCodexPetAnimations.idle.row, 0);
  assert.equal(defaultCodexPetAnimations.runningRight.row, 1);
  assert.equal(defaultCodexPetAnimations.runningLeft.row, 2);
  assert.equal(defaultCodexPetAnimations.waving.row, 3);
  assert.equal(defaultCodexPetAnimations.jumping.row, 4);
  assert.equal(defaultCodexPetAnimations.failed.row, 5);
  assert.equal(defaultCodexPetAnimations.waiting.row, 6);
  assert.equal(defaultCodexPetAnimations.running.row, 7);
  assert.equal(defaultCodexPetAnimations.review.row, 8);
});

test('frame math wraps frames and maps to background coordinates', () => {
  const frame = getCodexPetFrame({ animation: 'runningRight', frame: 10 });

  assert.equal(frame.row, 1);
  assert.equal(frame.frame, 2);
  assert.equal(frame.frameWidth, 192);
  assert.equal(frame.frameHeight, 208);
  assert.equal(frame.backgroundWidth, 1536);
  assert.equal(frame.backgroundHeight, 1872);
  assert.equal(frame.backgroundPositionX, -384);
  assert.equal(frame.backgroundPositionY, -208);
});

test('v1 remains the default when spriteVersionNumber is omitted', () => {
  const manifest = {
    id: 'legacy',
    displayName: 'Legacy pet',
    spritesheetPath: 'spritesheet.webp',
  };
  const frame = getCodexPetFrame({
    manifest,
    animation: 'review',
    frame: 2,
    lookDirection: 180,
  });

  assert.equal(getCodexPetAtlas({ manifest }).rows, 9);
  assert.equal(frame.row, 8);
  assert.equal(frame.frame, 2);
  assert.equal(frame.backgroundHeight, 1872);
  assert.equal(frame.lookDirection, undefined);
});

test('v2 manifests use the 8 x 11 atlas and all 16 clockwise look cells', () => {
  const manifest = {
    id: 'v2',
    displayName: 'V2 pet',
    spriteVersionNumber: 2,
    spritesheetPath: 'spritesheet.webp',
  };

  assert.equal(codexPetV2Atlas.rows, 11);
  assert.deepEqual(codexPetLookDirections, [
    0,
    22.5,
    45,
    67.5,
    90,
    112.5,
    135,
    157.5,
    180,
    202.5,
    225,
    247.5,
    270,
    292.5,
    315,
    337.5,
  ]);

  const up = getCodexPetFrame({ manifest, lookDirection: 0 });
  const right = getCodexPetFrame({ manifest, lookDirection: 90 });
  const down = getCodexPetFrame({ manifest, lookDirection: 180 });
  const left = getCodexPetFrame({ manifest, lookDirection: 270 });
  const wrapped = getCodexPetFrame({ manifest, lookDirection: -22.5 });

  assert.deepEqual([up.row, up.frame], [9, 0]);
  assert.deepEqual([right.row, right.frame], [9, 4]);
  assert.deepEqual([down.row, down.frame], [10, 0]);
  assert.deepEqual([left.row, left.frame], [10, 4]);
  assert.deepEqual([wrapped.row, wrapped.frame], [10, 7]);
  assert.equal(left.backgroundHeight, 2288);
  assert.equal(left.backgroundPositionX, -768);
  assert.equal(left.backgroundPositionY, -2080);
});

test('look vectors use screen coordinates, quantize to 22.5 degrees, and honor the deadzone', () => {
  assert.equal(resolveCodexPetLookDirection({ x: 0, y: -1 }), 0);
  assert.equal(resolveCodexPetLookDirection({ x: 1, y: 0 }), 90);
  assert.equal(resolveCodexPetLookDirection({ x: 0, y: 1 }), 180);
  assert.equal(resolveCodexPetLookDirection({ x: -1, y: 0 }), 270);
  assert.equal(resolveCodexPetLookDirection(31), 22.5);
  assert.equal(resolveCodexPetLookDirection({ x: 0.1, y: 0.1 }, 0.2), undefined);

  const deadzoneFrame = getCodexPetFrame({
    spriteVersionNumber: 2,
    animation: 'idle',
    frame: 3,
    lookDirection: { x: 0.1, y: 0.1 },
    lookDeadzone: 0.2,
  });
  assert.deepEqual([deadzoneFrame.row, deadzoneFrame.frame], [0, 3]);
});

test('explicit atlas geometry overrides the version-derived atlas', () => {
  const atlas = getCodexPetAtlas({ spriteVersionNumber: 2, atlas: { rows: 12, frameWidth: 96 } });

  assert.equal(atlas.rows, 12);
  assert.equal(atlas.frameWidth, 96);
  assert.equal(atlas.frameHeight, 208);
});

test('style variables produce a visible scaled sprite frame', () => {
  const vars = getCodexPetStyleVars({
    src: '/pets/frieren/spritesheet.webp',
    animation: 'runningRight',
    frame: 2,
    size: 240,
    offsetX: 16,
    offsetY: 5,
  });

  assert.equal(vars['--codex-pet-src'], 'url("/pets/frieren/spritesheet.webp")');
  assert.equal(vars['--codex-pet-display-width'], '240px');
  assert.equal(vars['--codex-pet-display-height'], '260px');
  assert.equal(vars['--codex-pet-x'], '-384px');
  assert.equal(vars['--codex-pet-y'], '-208px');
  assert.equal(vars['--codex-pet-offset-x'], '20px');
  assert.equal(vars['--codex-pet-offset-y'], '6.25px');
  assert.equal(vars['--codex-pet-scale'], '1.25');

  const cssText = getCodexPetCssText(vars);
  assert.match(cssText, /--codex-pet-src: url\("\/pets\/frieren\/spritesheet\.webp"\);/);
  assert.match(cssText, /--codex-pet-x: -384px;/);
});

test('style variables derive v2 atlas geometry from the manifest', () => {
  const vars = getCodexPetStyleVars({
    src: '/pets/v2/spritesheet.webp',
    manifest: { spriteVersionNumber: 2 },
    lookDirection: { x: 1, y: 0 },
  });

  assert.equal(vars['--codex-pet-background-height'], '2288px');
  assert.equal(vars['--codex-pet-x'], '-768px');
  assert.equal(vars['--codex-pet-y'], '-1872px');
});

test('manifest spritesheet paths resolve for absolute, root-relative, and manifest-relative URLs', () => {
  assert.equal(
    resolvePetSpritesheet({ spritesheetPath: 'https://cdn.example/pets/frieren/spritesheet.webp' }),
    'https://cdn.example/pets/frieren/spritesheet.webp',
  );
  assert.equal(
    resolvePetSpritesheet({ spritesheetPath: '/pets/frieren/spritesheet.webp' }, '/pets/frieren/pet.json'),
    '/pets/frieren/spritesheet.webp',
  );
  assert.equal(
    resolvePetSpritesheet({ spritesheetPath: './spritesheet.webp' }, 'https://cdn.example/pets/frieren/pet.json'),
    'https://cdn.example/pets/frieren/spritesheet.webp',
  );
  assert.equal(
    resolvePetSpritesheet({ spritesheetPath: './spritesheet.webp' }, '/pets/frieren/pet.json'),
    '/pets/frieren/spritesheet.webp',
  );
  assert.equal(
    resolvePetSpritesheet({ spritesheetPath: '../shared/spritesheet.webp' }, 'pets/frieren/pet.json'),
    'pets/shared/spritesheet.webp',
  );
});
