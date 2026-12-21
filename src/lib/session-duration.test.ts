import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  estimateConfiguredSessionDurationSec,
  estimateSessionDurationSec,
  SEC_PER_REP,
  type SessionDurationExercise,
} from "./session-duration";

function ex(
  partial: Partial<SessionDurationExercise> &
    Pick<SessionDurationExercise, "tracking_mode" | "sets" | "rest_sec">,
): SessionDurationExercise {
  return partial;
}

describe("estimateSessionDurationSec", () => {
  it("returns 0 for an empty session", () => {
    assert.equal(estimateSessionDurationSec([]), 0);
  });

  it("estimates reps work and drops rest after the final set", () => {
    // 3×8 reps @ 3s = 72 work; rest 90×3 − 90 final = 180 → 252
    assert.equal(
      estimateSessionDurationSec([
        ex({
          tracking_mode: "reps",
          sets: 3,
          target_reps: 8,
          rest_sec: 90,
        }),
      ]),
      3 * 8 * SEC_PER_REP + 3 * 90 - 90,
    );
  });

  it("estimates duration work exactly", () => {
    // 3×30s + 45×3 − 45 = 90 + 135 − 45 = 180
    assert.equal(
      estimateSessionDurationSec([
        ex({
          tracking_mode: "duration",
          sets: 3,
          target_duration_sec: 30,
          rest_sec: 45,
        }),
      ]),
      180,
    );
  });

  it("uses defaults when targets are missing", () => {
    // defaults: 8 reps / 30s duration
    assert.equal(
      estimateSessionDurationSec([
        ex({ tracking_mode: "reps", sets: 1, rest_sec: 60 }),
      ]),
      8 * SEC_PER_REP,
    );
    assert.equal(
      estimateSessionDurationSec([
        ex({ tracking_mode: "duration", sets: 1, rest_sec: 60 }),
      ]),
      30,
    );
  });

  it("counts rest between exercises via the prior exercise's last-set rest", () => {
    const exercises = [
      ex({
        tracking_mode: "reps",
        sets: 2,
        target_reps: 10,
        rest_sec: 60,
      }),
      ex({
        tracking_mode: "duration",
        sets: 2,
        target_duration_sec: 40,
        rest_sec: 30,
      }),
    ];
    // ex1: 2×30 work + 2×60 rest = 180
    // ex2: 2×40 work + 2×30 rest = 140
    // minus final rest 30 → 290
    assert.equal(estimateSessionDurationSec(exercises), 290);
  });

  it("has no rest for a single set", () => {
    assert.equal(
      estimateSessionDurationSec([
        ex({
          tracking_mode: "reps",
          sets: 1,
          target_reps: 5,
          rest_sec: 120,
        }),
      ]),
      5 * SEC_PER_REP,
    );
  });

  it("uses a 30s transition between warmup and main", () => {
    const exercises = [
      ex({
        tracking_mode: "duration",
        sets: 1,
        target_duration_sec: 45,
        rest_sec: 5,
        section: "warmup",
      }),
      ex({
        tracking_mode: "duration",
        sets: 1,
        target_duration_sec: 30,
        rest_sec: 5,
        section: "warmup",
      }),
      ex({
        tracking_mode: "reps",
        sets: 1,
        target_reps: 8,
        rest_sec: 90,
        section: "main",
      }),
    ];
    // warmup: 45+30 work, 5 rest between; +30 transition; main: 24 work
    assert.equal(
      estimateSessionDurationSec(exercises),
      45 + 5 + 30 + 30 + 8 * SEC_PER_REP,
    );
  });

  it("adds configured warm-up minutes and the handoff when enabled", () => {
    const main = [
      ex({
        tracking_mode: "reps",
        sets: 1,
        target_reps: 8,
        rest_sec: 90,
        section: "main",
      }),
    ];
    assert.equal(
      estimateConfiguredSessionDurationSec(main, {
        enabled: true,
        durationMin: 5,
      }),
      5 * 60 + 30 + 8 * SEC_PER_REP,
    );
    assert.equal(
      estimateConfiguredSessionDurationSec(main, {
        enabled: false,
        durationMin: 5,
      }),
      8 * SEC_PER_REP,
    );
  });
});
