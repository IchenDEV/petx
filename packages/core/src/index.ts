export type CodexPetAnimationName =
  | 'idle'
  | 'runningRight'
  | 'runningLeft'
  | 'waving'
  | 'jumping'
  | 'failed'
  | 'waiting'
  | 'sleeping'
  | 'review'
  | 'running';

export type CodexPetSpriteVersion = 1 | 2;

export type CodexPetLookVector = {
  /** Horizontal screen-space component. Positive values point right. */
  x: number;
  /** Vertical screen-space component. Positive values point down. */
  y: number;
};

/** Clockwise degrees from up, or a screen-space vector. */
export type CodexPetLookDirection = number | CodexPetLookVector;

export type CodexPetManifest = {
  id: string;
  displayName: string;
  description?: string;
  /** Omitted manifests use the legacy 8 x 9 v1 atlas contract. */
  spriteVersionNumber?: number;
  spritesheetPath: string;
};

export type CodexPetAnimation = {
  row: number;
  frames: number;
  frameInterval?: number;
};

export type CodexPetAnimations = Record<string, CodexPetAnimation>;

export type CodexPetAtlas = {
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
};

export type CodexPetFrame = {
  animation: string;
  row: number;
  frame: number;
  frameWidth: number;
  frameHeight: number;
  backgroundWidth: number;
  backgroundHeight: number;
  backgroundPositionX: number;
  backgroundPositionY: number;
  /** Quantized clockwise degrees from up when a v2 look cell is active. */
  lookDirection?: number;
};

export type CodexPetStyleVars = Record<string, string | undefined>;

export const codexPetV1Atlas: CodexPetAtlas = {
  frameWidth: 192,
  frameHeight: 208,
  columns: 8,
  rows: 9,
};

export const codexPetV2Atlas: CodexPetAtlas = {
  ...codexPetV1Atlas,
  rows: 11,
};

/** Legacy default kept for callers that do not provide a manifest or version. */
export const defaultCodexPetAtlas = codexPetV1Atlas;

export const codexPetLookDirections = [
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
] as const;

export const defaultCodexPetAnimations: Record<CodexPetAnimationName, CodexPetAnimation> = {
  idle: { row: 0, frames: 6, frameInterval: 160 },
  runningRight: { row: 1, frames: 8, frameInterval: 120 },
  runningLeft: { row: 2, frames: 8, frameInterval: 120 },
  waving: { row: 3, frames: 4, frameInterval: 140 },
  jumping: { row: 4, frames: 5, frameInterval: 140 },
  failed: { row: 5, frames: 8, frameInterval: 140 },
  waiting: { row: 6, frames: 6, frameInterval: 150 },
  sleeping: { row: 6, frames: 6, frameInterval: 150 },
  running: { row: 7, frames: 6, frameInterval: 120 },
  review: { row: 8, frames: 6, frameInterval: 150 },
};

export const defaultFrameInterval = 140;

export function getCodexPetAnimation(
  animation: string,
  animations: CodexPetAnimations = defaultCodexPetAnimations,
): CodexPetAnimation {
  return animations[animation] ?? defaultCodexPetAnimations.idle;
}

export function isCodexPetV2(options: {
  manifest?: Pick<CodexPetManifest, 'spriteVersionNumber'>;
  spriteVersionNumber?: number;
}): boolean {
  return (options.spriteVersionNumber ?? options.manifest?.spriteVersionNumber) === 2;
}

export function getCodexPetAtlas(options: {
  atlas?: Partial<CodexPetAtlas>;
  manifest?: Pick<CodexPetManifest, 'spriteVersionNumber'>;
  spriteVersionNumber?: number;
} = {}): CodexPetAtlas {
  const baseAtlas = isCodexPetV2(options) ? codexPetV2Atlas : codexPetV1Atlas;
  return { ...baseAtlas, ...options.atlas };
}

/**
 * Resolves a v2 look input to one of the 16 atlas directions.
 * Degrees are clockwise from up. Vector coordinates use screen space:
 * positive x points right and positive y points down.
 */
export function resolveCodexPetLookDirection(
  direction: CodexPetLookDirection | undefined,
  deadzone = 0,
): number | undefined {
  if (direction === undefined) {
    return undefined;
  }

  let degrees: number;
  if (typeof direction === 'number') {
    degrees = direction;
  } else {
    if (!Number.isFinite(direction.x) || !Number.isFinite(direction.y)) {
      return undefined;
    }

    const magnitude = Math.hypot(direction.x, direction.y);
    if (magnitude === 0 || magnitude <= Math.max(0, deadzone)) {
      return undefined;
    }

    degrees = (Math.atan2(direction.x, -direction.y) * 180) / Math.PI;
  }

  if (!Number.isFinite(degrees)) {
    return undefined;
  }

  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % codexPetLookDirections.length;
  return codexPetLookDirections[index];
}

export function getCodexPetFrame(options: {
  animation?: string;
  frame?: number;
  atlas?: Partial<CodexPetAtlas>;
  animations?: CodexPetAnimations;
  manifest?: Pick<CodexPetManifest, 'spriteVersionNumber'>;
  spriteVersionNumber?: number;
  lookDirection?: CodexPetLookDirection;
  lookDeadzone?: number;
}): CodexPetFrame {
  const atlas = getCodexPetAtlas(options);
  const animationName = options.animation ?? 'idle';
  const animation = getCodexPetAnimation(animationName, options.animations);
  const safeFrame = Math.max(0, Math.floor(options.frame ?? 0)) % animation.frames;
  const lookDirection = isCodexPetV2(options)
    ? resolveCodexPetLookDirection(options.lookDirection, options.lookDeadzone)
    : undefined;
  const lookIndex = lookDirection === undefined ? undefined : Math.round(lookDirection / 22.5) % 16;
  const row = lookIndex === undefined ? animation.row : 9 + Math.floor(lookIndex / 8);
  const frame = lookIndex === undefined ? safeFrame : lookIndex % 8;

  return {
    animation: animationName,
    row,
    frame,
    frameWidth: atlas.frameWidth,
    frameHeight: atlas.frameHeight,
    backgroundWidth: atlas.frameWidth * atlas.columns,
    backgroundHeight: atlas.frameHeight * atlas.rows,
    backgroundPositionX: frame * -atlas.frameWidth,
    backgroundPositionY: row * -atlas.frameHeight,
    lookDirection,
  };
}

export function getCodexPetStyleVars(options: {
  src?: string;
  animation?: string;
  frame?: number;
  size?: number | string;
  offsetX?: number | string;
  offsetY?: number | string;
  atlas?: Partial<CodexPetAtlas>;
  animations?: CodexPetAnimations;
  manifest?: Pick<CodexPetManifest, 'spriteVersionNumber'>;
  spriteVersionNumber?: number;
  lookDirection?: CodexPetLookDirection;
  lookDeadzone?: number;
}): CodexPetStyleVars {
  const frame = getCodexPetFrame(options);
  const displayWidth = options.size
    ? typeof options.size === 'number'
      ? `${options.size}px`
      : options.size
    : `${frame.frameWidth}px`;
  const displayHeight = options.size
    ? typeof options.size === 'number'
      ? `${(options.size * frame.frameHeight) / frame.frameWidth}px`
      : `calc(${options.size} * ${frame.frameHeight / frame.frameWidth})`
    : `${frame.frameHeight}px`;
  const scale = getScale(options.size, frame.frameWidth);

  return {
    '--codex-pet-src': options.src ? `url("${options.src}")` : undefined,
    '--codex-pet-frame-width': `${frame.frameWidth}px`,
    '--codex-pet-frame-height': `${frame.frameHeight}px`,
    '--codex-pet-display-width': displayWidth,
    '--codex-pet-display-height': displayHeight,
    '--codex-pet-background-width': `${frame.backgroundWidth}px`,
    '--codex-pet-background-height': `${frame.backgroundHeight}px`,
    '--codex-pet-x': `${frame.backgroundPositionX}px`,
    '--codex-pet-y': `${frame.backgroundPositionY}px`,
    '--codex-pet-offset-x': formatCssLength(options.offsetX, scale),
    '--codex-pet-offset-y': formatCssLength(options.offsetY, scale),
    '--codex-pet-scale': `${scale}`,
  };
}

export function getCodexPetCssText(vars: CodexPetStyleVars): string {
  return Object.entries(vars)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([key, value]) => `${key}: ${value};`)
    .join(' ');
}

export function resolvePetSpritesheet(manifest: CodexPetManifest, manifestUrl?: string): string {
  if (isAbsoluteUrl(manifest.spritesheetPath) || manifest.spritesheetPath.startsWith('/')) {
    return manifest.spritesheetPath;
  }

  if (!manifestUrl) {
    return manifest.spritesheetPath;
  }

  if (isAbsoluteUrl(manifestUrl)) {
    return new URL(manifest.spritesheetPath, manifestUrl).toString();
  }

  return resolveRelativeUrl(manifest.spritesheetPath, manifestUrl);
}

function isAbsoluteUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function resolveRelativeUrl(value: string, baseUrl: string): string {
  const baseDirectory = baseUrl.endsWith('/') ? baseUrl : baseUrl.slice(0, baseUrl.lastIndexOf('/') + 1);
  const keepsLeadingSlash = baseUrl.startsWith('/');
  const parts = `${baseDirectory}${value}`.split('/');
  const normalized: string[] = [];

  for (const part of parts) {
    if (!part || part === '.') {
      continue;
    }

    if (part === '..') {
      normalized.pop();
      continue;
    }

    normalized.push(part);
  }

  return `${keepsLeadingSlash ? '/' : ''}${normalized.join('/')}`;
}

function formatCssLength(value: number | string | undefined, scale: number): string {
  if (value === undefined) {
    return '0px';
  }

  return typeof value === 'number' ? `${value * scale}px` : value;
}

function getScale(size: number | string | undefined, frameWidth: number): number {
  if (typeof size === 'number') {
    return size / frameWidth;
  }

  if (typeof size === 'string' && size.endsWith('px')) {
    const parsed = Number(size.slice(0, -2));
    return Number.isFinite(parsed) ? parsed / frameWidth : 1;
  }

  return 1;
}
