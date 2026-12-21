import {
  WARMUP_EXERCISES,
  WARMUP_REST_SEC,
  warmupVariantKey,
  type WarmupArea,
  type WarmupExercise,
  type WarmupPhase,
} from "@/data/warmup-library";
import type { WarmupConfig, WarmupType } from "@/domain/warmup/config";

export const REQUIRED_AREAS: Record<WarmupType, readonly WarmupArea[]> = {
  upper: ["neck", "shoulders", "shoulder_blades", "upper_back", "elbows", "wrists"],
  lower: ["hips", "knees", "ankles", "glutes", "hamstrings", "quads"],
  full: ["shoulders", "upper_back", "trunk", "hips", "knees", "ankles"],
  core: ["trunk_bracing", "rotation", "side_bending", "lower_back", "pelvis", "hips"],
  mobility: ["neck", "shoulders", "upper_back", "hips", "ankles", "wrists"],
};

const PHASE_ORDER: WarmupPhase[] = ["pulse", "mobility", "activation"];
const MIN_MOVE_SEC = 20;
const MAX_MOVE_SEC = 60;
const TIME_TOLERANCE_SEC = 10;

export type GeneratedWarmupMove = {
  name: string;
  targetDurationSec: number;
  restSec: number;
};

export type GenerateWarmupInput = {
  type: WarmupType;
  durationMin: number;
  band: boolean;
  rope: boolean;
  /** Catalog exercise names used in recent completed warm-ups. */
  recentNames?: readonly string[];
  random?: () => number;
};

function mulberry32(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRandom(seed: number) {
  return mulberry32(seed);
}

function eligible(move: WarmupExercise, input: GenerateWarmupInput) {
  if (!move.types.includes(input.type)) return false;
  if (move.equipment === "band" && !input.band) return false;
  if (move.equipment === "rope" && !input.rope) return false;
  return true;
}

function targetMoveCount(durationMin: number) {
  // 3 min → 5, 10 min → 15.
  return Math.round(5 + ((durationMin - 3) / 7) * 10);
}

function slotBudget(count: number) {
  const pulse = Math.max(1, Math.round(count * 0.2));
  const activation = Math.max(1, Math.round(count * 0.3));
  const mobility = Math.max(1, count - pulse - activation);
  return { pulse, mobility, activation };
}

function coversMissing(move: WarmupExercise, missing: Set<WarmupArea>) {
  return move.areas.some((area) => missing.has(area));
}

function scoreMove(
  move: WarmupExercise,
  missing: Set<WarmupArea>,
  recent: Set<string>,
  random: () => number,
) {
  const cover = move.areas.filter((area) => missing.has(area)).length;
  const fresh = recent.has(move.name.toLowerCase()) ? 0 : 1;
  return cover * 100 + fresh * 10 + random();
}

function pickBest(
  pool: WarmupExercise[],
  missing: Set<WarmupArea>,
  recent: Set<string>,
  random: () => number,
  used: Set<string>,
) {
  const unused = pool.filter(
    (move) => !used.has(warmupVariantKey(move.name)),
  );
  if (unused.length === 0) return null;
  const covering = unused.filter((move) => coversMissing(move, missing));
  const coveringFresh = covering.filter(
    (move) => !recent.has(move.name.toLowerCase()),
  );
  const unusedFresh = unused.filter(
    (move) => !recent.has(move.name.toLowerCase()),
  );
  // Cover missing areas first, then prefer moves not used recently, then random.
  const candidates =
    coveringFresh.length > 0
      ? coveringFresh
      : covering.length > 0
        ? covering
        : unusedFresh.length > 0
          ? unusedFresh
          : unused;

  let best: WarmupExercise | null = null;
  let bestScore = -Infinity;
  for (const move of candidates) {
    const score = scoreMove(move, missing, recent, random);
    if (score > bestScore) {
      best = move;
      bestScore = score;
    }
  }
  return best;
}

function totalSec(moves: GeneratedWarmupMove[]) {
  if (moves.length === 0) return 0;
  const work = moves.reduce((sum, move) => sum + move.targetDurationSec, 0);
  return work + Math.max(0, moves.length - 1) * WARMUP_REST_SEC;
}

function fitDuration(moves: GeneratedWarmupMove[], targetSec: number) {
  const next = moves.map((move) => ({ ...move }));
  let guard = 0;
  while (Math.abs(totalSec(next) - targetSec) > TIME_TOLERANCE_SEC && guard < 200) {
    guard += 1;
    const delta = totalSec(next) - targetSec;
    if (delta > 0) {
      const candidate = [...next]
        .map((move, index) => ({ move, index }))
        .filter(({ move }) => move.targetDurationSec > MIN_MOVE_SEC)
        .sort((a, b) => b.move.targetDurationSec - a.move.targetDurationSec)[0];
      if (!candidate) break;
      next[candidate.index]!.targetDurationSec -= 5;
    } else {
      const candidate = [...next]
        .map((move, index) => ({ move, index }))
        .filter(({ move }) => move.targetDurationSec < MAX_MOVE_SEC)
        .sort((a, b) => a.move.targetDurationSec - b.move.targetDurationSec)[0];
      if (!candidate) break;
      next[candidate.index]!.targetDurationSec += 5;
    }
  }
  return next;
}

function coversAll(
  moves: readonly WarmupExercise[],
  required: readonly WarmupArea[],
) {
  const covered = new Set(moves.flatMap((move) => move.areas));
  return required.every((area) => covered.has(area));
}

function ensureEquipment(
  selected: WarmupExercise[],
  pool: WarmupExercise[],
  equipment: "band" | "rope",
  required: readonly WarmupArea[],
  recent: Set<string>,
  random: () => number,
) {
  if (selected.some((move) => move.equipment === equipment)) return selected;
  const used = new Set(selected.map((move) => warmupVariantKey(move.name)));
  const pick = pickBest(
    pool.filter((move) => move.equipment === equipment),
    new Set(),
    recent,
    random,
    used,
  );
  if (!pick) return selected;
  const swapped = (at: number) =>
    selected.map((move, index) => (index === at ? pick : move));
  // Swap out a same-phase move only if no required area gets lost.
  const replaceAt = selected.findIndex(
    (move, index) =>
      move.phase === pick.phase &&
      move.equipment !== "band" &&
      move.equipment !== "rope" &&
      coversAll(swapped(index), required),
  );
  return replaceAt >= 0 ? swapped(replaceAt) : [...selected, pick];
}

/**
 * Build a warm-up sequence for one workout.
 * Order is pulse → mobility → activation. Every required area is covered.
 */
export function generateWarmup(input: GenerateWarmupInput): GeneratedWarmupMove[] {
  const random = input.random ?? Math.random;
  const recent = new Set(
    (input.recentNames ?? []).map((name) => name.toLowerCase()),
  );
  const pool = WARMUP_EXERCISES.filter((move) => eligible(move, input));
  const required = REQUIRED_AREAS[input.type];
  const missing = new Set<WarmupArea>(required);
  const used = new Set<string>();
  let selected: WarmupExercise[] = [];
  const count = targetMoveCount(input.durationMin);
  const budget = slotBudget(count);

  const addFrom = (candidates: WarmupExercise[]) => {
    const pick = pickBest(candidates, missing, recent, random, used);
    if (!pick) return false;
    selected.push(pick);
    used.add(warmupVariantKey(pick.name));
    for (const covered of pick.areas) missing.delete(covered);
    return true;
  };
  const ofPhase = (phase: WarmupPhase) =>
    pool.filter((move) => move.phase === phase);
  const inPhase = (phase: WarmupPhase) =>
    selected.filter((move) => move.phase === phase).length;

  // Reserve both ends first so area coverage can't crowd them out.
  addFrom(ofPhase("pulse"));
  addFrom(ofPhase("activation"));

  for (const area of required) {
    if (!missing.has(area)) continue;
    addFrom(pool.filter((move) => move.areas.includes(area)));
  }

  for (const phase of PHASE_ORDER) {
    while (inPhase(phase) < budget[phase] && selected.length < count) {
      if (!addFrom(ofPhase(phase))) break;
    }
  }
  // Types without activation moves (mobility) give the spare slots to mobility.
  while (selected.length < count) {
    if (!addFrom(ofPhase("mobility"))) break;
  }

  if (input.band) {
    selected = ensureEquipment(selected, pool, "band", required, recent, random);
  }
  if (input.rope) {
    selected = ensureEquipment(selected, pool, "rope", required, recent, random);
  }

  const ordered = PHASE_ORDER.flatMap((phase) =>
    selected.filter((move) => move.phase === phase),
  );

  return fitDuration(
    ordered.map((move) => ({
      name: move.name,
      targetDurationSec: Math.min(
        MAX_MOVE_SEC,
        Math.max(MIN_MOVE_SEC, move.defaultDurationSec),
      ),
      restSec: WARMUP_REST_SEC,
    })),
    input.durationMin * 60,
  );
}

export function warmupBlockDurationSec(moves: readonly GeneratedWarmupMove[]) {
  return totalSec([...moves]);
}

export function configToGenerateInput(
  config: WarmupConfig,
  recentNames?: readonly string[],
  random?: () => number,
): GenerateWarmupInput {
  return {
    type: config.type,
    durationMin: config.durationMin,
    band: config.band,
    rope: config.rope,
    recentNames,
    random,
  };
}
