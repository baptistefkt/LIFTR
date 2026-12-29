import type { ImageSource } from "expo-image";
import { librarySlug } from "@/i18n/slug";

type ExerciseMedia = {
  /** Looping 2-pose (or similar) demo for the live session. */
  demo: ImageSource;
  /**
   * Still for list / card thumbnails.
   * Of the two demo poses, use the less neutral one: the position with the
   * most pronounced joint angles (usually the bottom or contracted pose).
   */
  thumb: ImageSource;
};

/**
 * Bundled exercise media keyed by `librarySlug(canonical English name)`.
 * Only curated library exercises — customs have no entry.
 */
const EXERCISE_MEDIA: Record<string, ExerciseMedia> = {
  // Dumbbells at the upper chest, elbows bent. Lockout is the open position.
  incline_dumbbell_press: {
    demo: require("../../assets/exercises/incline-dumbbell-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/incline-db-press-dark-lime-thumb.webp"),
  },
  // Elbows pulled back, dumbbells at the ribs. Arms hanging is the open position.
  chest_supported_db_row: {
    demo: require("../../assets/exercises/chest-supported-db-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/chest-supported-db-row-dark-lime-thumb.webp"),
  },
  // Arms raised to the sides. Arms down is the open position.
  dumbbell_lateral_raise: {
    demo: require("../../assets/exercises/dumbbell-lateral-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-lateral-raise-dark-lime-thumb.webp"),
  },
  // Bottom of the squat: hips and knees flexed. Standing is the open position.
  dumbbell_squat: {
    demo: require("../../assets/exercises/dumbbell-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-squat-dark-lime-thumb.webp"),
  },
  // Bottom of the squat: hips and knees flexed. Standing is the open position.
  goblet_squat: {
    demo: require("../../assets/exercises/goblet-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/goblet-squat-dark-lime-thumb.webp"),
  },
  // Bottom of the lunge. Standing with the feet together is the open position.
  reverse_lunge: {
    demo: require("../../assets/exercises/reverse-lunge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-lunge-dark-lime-thumb.webp"),
  },
  // Dumbbells lowered beside the head, elbows bent. Lockout is the open position.
  dumbbell_skull_crushers: {
    demo: require("../../assets/exercises/dumbbell-skull-crushers-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-skull-crushers-dark-lime-thumb.webp"),
  },
  // Deep squat: hips and knees are flexed, which is the exercise. Standing is neutral.
  barbell_back_squat: {
    demo: require("../../assets/exercises/barbell-back-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-back-squat-dark-lime-thumb.webp"),
  },
  // Deep front squat: knees and hips flexed. The tall rack position is neutral.
  barbell_front_squat: {
    demo: require("../../assets/exercises/barbell-front-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-front-squat-dark-lime-thumb.webp"),
  },
  // Knees bent against the platform. Straight legs are the open, less loaded angle.
  leg_press: {
    demo: require("../../assets/exercises/leg-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/leg-press-dark-lime-thumb.webp"),
  },
  // Deep split: front knee and hip flexed, rear knee lowered.
  bulgarian_split_squat: {
    demo: require("../../assets/exercises/bulgarian-split-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bulgarian-split-squat-dark-lime-thumb.webp"),
  },
  // Bottom of the lunge. Standing with the feet together is neutral.
  walking_lunges: {
    demo: require("../../assets/exercises/walking-lunges-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/walking-lunges-dark-lime-thumb.webp"),
  },
  // Knees bent under the pad. Straight legs are the open position.
  leg_extension: {
    demo: require("../../assets/exercises/leg-extension-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/leg-extension-dark-lime-thumb.webp"),
  },
  // Setup at the floor: hips and knees flexed, back hinged. Lockout is upright.
  conventional_deadlift: {
    demo: require("../../assets/exercises/conventional-deadlift-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/conventional-deadlift-dark-lime-thumb.webp"),
  },
  // Hinge: hips pushed back, torso inclined. Standing is the neutral end.
  romanian_deadlift_rdl: {
    demo: require("../../assets/exercises/romanian-deadlift-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/romanian-deadlift-dark-lime-thumb.webp"),
  },
  // Heels curled toward the glutes. Straight legs are the start.
  lying_leg_curl: {
    demo: require("../../assets/exercises/lying-leg-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/lying-leg-curl-dark-lime-thumb.webp"),
  },
  // Hips driven up. Sitting with the hips low is the resting position.
  barbell_hip_thrust: {
    demo: require("../../assets/exercises/barbell-hip-thrust-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-hip-thrust-dark-lime-thumb.webp"),
  },
  // Heels raised. Feet flat is the neutral ankle.
  standing_calf_raise: {
    demo: require("../../assets/exercises/standing-calf-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/standing-calf-raise-dark-lime-thumb.webp"),
  },
  // Heels raised off the platform. Feet flat is the neutral ankle.
  seated_calf_raise: {
    demo: require("../../assets/exercises/seated-calf-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/seated-calf-raise-dark-lime-thumb.webp"),
  },
  // Bar on the chest, elbows bent. Lockout is the open position.
  barbell_bench_press: {
    demo: require("../../assets/exercises/barbell-bench-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-bench-press-dark-lime-thumb.webp"),
  },
  // Dumbbells at the chest, elbows bent. Locked arms are the open position.
  dumbbell_bench_press: {
    demo: require("../../assets/exercises/dumbbell-bench-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-bench-press-dark-lime-thumb.webp"),
  },
  // Bar at the upper chest, elbows bent.
  incline_barbell_press: {
    demo: require("../../assets/exercises/incline-barbell-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/incline-barbell-press-dark-lime-thumb.webp"),
  },
  // Chest near the floor. Straight arms are the open plank.
  push_up: {
    demo: require("../../assets/exercises/push-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/push-up-dark-lime-thumb.webp"),
  },
  // Elbows bent, torso leaned forward. Straight arms are the top.
  chest_dip: {
    demo: require("../../assets/exercises/chest-dip-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/chest-dip-dark-lime-thumb.webp"),
  },
  // Hands together in front of the chest. Arms wide is the open position.
  cable_crossover: {
    demo: require("../../assets/exercises/cable-crossover-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-crossover-dark-lime-thumb.webp"),
  },
  // Handles together. Arms wide is the open position.
  pec_deck_fly_machine: {
    demo: require("../../assets/exercises/pec-deck-fly-machine-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/pec-deck-fly-machine-dark-lime-thumb.webp"),
  },
  // Chin at the bar, elbows bent. The dead hang is the open position.
  pull_up: {
    demo: require("../../assets/exercises/pull-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/pull-up-dark-lime-thumb.webp"),
  },
  // Bar at the upper chest, elbows down. Arms overhead is the open position.
  lat_pulldown: {
    demo: require("../../assets/exercises/lat-pulldown-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/lat-pulldown-dark-lime-thumb.webp"),
  },
  // Dumbbells at the shoulders, elbows forward. Arms overhead is the open position.
  arnold_press: {
    demo: require("../../assets/exercises/arnold-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/arnold-press-dark-lime-thumb.webp"),
  },
  // Bar at the chest, elbows bent. Arms down is the open position.
  cable_bicep_curl: {
    demo: require("../../assets/exercises/cable-bicep-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-bicep-curl-dark-lime-thumb.webp"),
  },
  // Shoulders shrugged toward the ears. Shoulders down is the open position.
  barbell_shrug: {
    demo: require("../../assets/exercises/barbell-shrug-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-shrug-dark-lime-thumb.webp"),
  },
  // Bar at the chest, elbows high. Arms down is the open position.
  barbell_upright_row: {
    demo: require("../../assets/exercises/barbell-upright-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-upright-row-dark-lime-thumb.webp"),
  },
  // Both sides are contracted. Thumb uses the first bicycle side.
  bicycle_crunch: {
    demo: require("../../assets/exercises/bicycle-crunch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bicycle-crunch-dark-lime-thumb.webp"),
  },
  // Bar at the chest, elbows bent. Arms down is the open position.
  barbell_bicep_curl: {
    demo: require("../../assets/exercises/barbell-bicep-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-bicep-curl-dark-lime-thumb.webp"),
  },
  // Bar at the stomach, elbows back. Arms hanging is the open position.
  barbell_bent_over_row: {
    demo: require("../../assets/exercises/barbell-bent-over-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-bent-over-row-dark-lime-thumb.webp"),
  },
  // Dumbbells at the shoulders, elbows bent. Arms down is the open position.
  dumbbell_hammer_curl: {
    demo: require("../../assets/exercises/dumbbell-hammer-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-hammer-curl-dark-lime-thumb.webp"),
  },
  // Dumbbell at the hip, elbow bent. Arm hanging is the open position.
  single_arm_dumbbell_row: {
    demo: require("../../assets/exercises/single-arm-dumbbell-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/single-arm-dumbbell-row-dark-lime-thumb.webp"),
  },
  // Dumbbells at the shoulders, elbows bent. Arms overhead is the open position.
  seated_db_shoulder_press: {
    demo: require("../../assets/exercises/seated-db-shoulder-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/seated-db-shoulder-press-dark-lime-thumb.webp"),
  },
  // Arms wide, chest stretched. Hands together is the closed position.
  dumbbell_chest_fly: {
    demo: require("../../assets/exercises/dumbbell-chest-fly-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-chest-fly-dark-lime-thumb.webp"),
  },
  // Dumbbell behind the head, arms long. Arms over the chest is the start.
  dumbbell_pullover: {
    demo: require("../../assets/exercises/dumbbell-pullover-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-pullover-dark-lime-thumb.webp"),
  },
  // Dumbbells at shoulder height. Arms down is the open position.
  dumbbell_front_raise: {
    demo: require("../../assets/exercises/dumbbell-front-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-front-raise-dark-lime-thumb.webp"),
  },
  // Dumbbells at the shoulders, elbows bent. Arms hanging is the open position.
  incline_db_bicep_curl: {
    demo: require("../../assets/exercises/incline-db-bicep-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/incline-db-bicep-curl-dark-lime-thumb.webp"),
  },
  // Dumbbell at the shoulder, elbow bent. Arm hanging is the open position.
  concentration_curl: {
    demo: require("../../assets/exercises/concentration-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/concentration-curl-dark-lime-thumb.webp"),
  },
  // Dumbbells at the shoulders, palms down. Arms down is the open position.
  zottman_curl: {
    demo: require("../../assets/exercises/zottman-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/zottman-curl-dark-lime-thumb.webp"),
  },
  // Arm extended back, elbow straight. Elbow bent is the start.
  dumbbell_tricep_kickback: {
    demo: require("../../assets/exercises/dumbbell-tricep-kickback-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-tricep-kickback-dark-lime-thumb.webp"),
  },
  // Bar overhead, elbows bent. Lowered bar toward the head is the other pose.
  skull_crushers: {
    demo: require("../../assets/exercises/skull-crushers-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/skull-crushers-dark-lime-thumb.webp"),
  },
  // Setup at the floor inside the trap bar. Lockout is upright.
  trap_bar_deadlift: {
    demo: require("../../assets/exercises/trap-bar-deadlift-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/trap-bar-deadlift-dark-lime-thumb.webp"),
  },
  // Wide stance at the floor: hips and knees flexed. Lockout is upright.
  sumo_deadlift: {
    demo: require("../../assets/exercises/sumo-deadlift-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/sumo-deadlift-dark-lime-thumb.webp"),
  },
  // Hinge: torso nearly parallel, knees soft. Standing is the open position.
  good_morning: {
    demo: require("../../assets/exercises/good-morning-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/good-morning-dark-lime-thumb.webp"),
  },
  // Bar at the lower chest, elbows bent. Lockout is the open position.
  decline_barbell_bench_press: {
    demo: require("../../assets/exercises/decline-barbell-bench-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/decline-barbell-bench-press-dark-lime-thumb.webp"),
  },
  // Bar overhead, legs straight. The dip is the loaded start.
  push_press: {
    demo: require("../../assets/exercises/push-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/push-press-dark-lime-thumb.webp"),
  },
  // Arms locked out. Bar at the chest is the other pose.
  close_grip_bench_press: {
    demo: require("../../assets/exercises/close-grip-bench-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/close-grip-bench-press-dark-lime-thumb.webp"),
  },
  // Wrists curled up. Wrists extended is the open position.
  barbell_wrist_curl: {
    demo: require("../../assets/exercises/barbell-wrist-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-wrist-curl-dark-lime-thumb.webp"),
  },
  // Wrists extended up. Wrists lowered is the open position.
  barbell_reverse_wrist_curl: {
    demo: require("../../assets/exercises/barbell-reverse-wrist-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-reverse-wrist-curl-dark-lime-thumb.webp"),
  },
  // Opposite arm and leg extended. Tabletop with the limbs stacked is the start.
  dead_bug: {
    demo: require("../../assets/exercises/dead-bug-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dead-bug-dark-lime-thumb.webp"),
  },
  // Torso lowered toward the floor. Kneeling upright is the start.
  nordic_hamstring_curl: {
    demo: require("../../assets/exercises/nordic-hamstring-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/nordic-hamstring-curl-dark-lime-thumb.webp"),
  },
  // Static forearm plank hold.
  plank: {
    demo: require("../../assets/exercises/plank-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/plank-dark-lime-thumb.webp"),
  },
  // Handle at the stomach, elbows back. Arms long is the open position.
  seated_cable_row: {
    demo: require("../../assets/exercises/seated-cable-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/seated-cable-row-dark-lime-thumb.webp"),
  },
  // Bar at the thighs, arms long. Arms forward is the open position.
  straight_arm_cable_pulldown: {
    demo: require("../../assets/exercises/straight-arm-cable-pulldown-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/straight-arm-cable-pulldown-dark-lime-thumb.webp"),
  },
  // Arms pressed down. Elbows bent is the start.
  tricep_cable_pushdown: {
    demo: require("../../assets/exercises/tricep-cable-pushdown-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/tricep-cable-pushdown-dark-lime-thumb.webp"),
  },
  // Ribs curled toward the pelvis. Kneeling tall is the open position.
  cable_crunch: {
    demo: require("../../assets/exercises/cable-crunch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-crunch-dark-lime-thumb.webp"),
  },
  // Handle lifted toward the opposite shoulder. Hands at the hip is the start.
  cable_woodchopper: {
    demo: require("../../assets/exercises/cable-woodchopper-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-woodchopper-dark-lime-thumb.webp"),
  },
  // Arms pressed forward. Hands at the chest is the start.
  pallof_press: {
    demo: require("../../assets/exercises/pallof-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/pallof-press-dark-lime-thumb.webp"),
  },
  // Arms open to the sides. Hands together is the start.
  reverse_pec_deck_fly: {
    demo: require("../../assets/exercises/reverse-pec-deck-fly-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-pec-deck-fly-dark-lime-thumb.webp"),
  },
  // Deep squat: knees and hips flexed. Lockout is the open position.
  machine_hack_squat: {
    demo: require("../../assets/exercises/machine-hack-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/machine-hack-squat-dark-lime-thumb.webp"),
  },
  // Pads open, inner thighs stretched. Pads together is the contracted pose.
  hip_adductor_machine: {
    demo: require("../../assets/exercises/hip-adductor-machine-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hip-adductor-machine-dark-lime-thumb.webp"),
  },
  // Arms pressed forward. Handles at the chest is the start.
  machine_chest_press: {
    demo: require("../../assets/exercises/machine-chest-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/machine-chest-press-dark-lime-thumb.webp"),
  },
  // Bar at the chest, elbows back. Arms hanging is the open position.
  t_bar_row: {
    demo: require("../../assets/exercises/t-bar-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/t-bar-row-dark-lime-thumb.webp"),
  },
  // Body extended, arms long. Kneeling with the wheel under the shoulders is the start.
  ab_wheel_rollout: {
    demo: require("../../assets/exercises/ab-wheel-rollout-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/ab-wheel-rollout-dark-lime-thumb.webp"),
  },
  // Mid-stride with the dumbbells at the sides.
  farmers_walk: {
    demo: require("../../assets/exercises/farmers-walk-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/farmers-walk-dark-lime-thumb.webp"),
  },
  // Hinge: hips back, bell between the legs. Standing with the bell at chest height is the other pose.
  kettlebell_swing: {
    demo: require("../../assets/exercises/kettlebell-swing-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/kettlebell-swing-dark-lime-thumb.webp"),
  },
  // Opposite knee driven up. The other stride is the matching pose.
  high_knees: {
    demo: require("../../assets/exercises/high-knees-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/high-knees-dark-lime-thumb.webp"),
  },
  // Rope passing under the feet. The overhead arc is the other pose.
  jump_rope: {
    demo: require("../../assets/exercises/jump-rope-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/jump-rope-dark-lime-thumb.webp"),
  },
  // Spine gently arched. The rounded cat position is the other pose.
  cat_cow: {
    demo: require("../../assets/exercises/cat-cow-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cat-cow-dark-lime-thumb.webp"),
  },
  // Deep side sit: working hip and knee flexed. The shallower step is the other pose.
  lateral_lunge: {
    demo: require("../../assets/exercises/lateral-lunge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/lateral-lunge-dark-lime-thumb.webp"),
  },
  // Heels raised on the step. Feet flat is the other pose.
  calf_raise: {
    demo: require("../../assets/exercises/calf-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/calf-raise-dark-lime-thumb.webp"),
  },
  // Bottom of the squat: hips and knees flexed. Standing is the open position.
  bodyweight_squat: {
    demo: require("../../assets/exercises/bodyweight-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bodyweight-squat-dark-lime-thumb.webp"),
  },
  // Opposite arm and leg extended. The tucked all-fours position is the start.
  bird_dog: {
    demo: require("../../assets/exercises/bird-dog-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bird-dog-dark-lime-thumb.webp"),
  },
  // Static side-plank hold.
  side_plank: {
    demo: require("../../assets/exercises/side-plank-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/side-plank-dark-lime-thumb.webp"),
  },
  // Arms and legs lifted. The flat prone position is the other pose.
  superman: {
    demo: require("../../assets/exercises/superman-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/superman-dark-lime-thumb.webp"),
  },
  // One knee marched up from the bridge. Both feet down is the other pose.
  glute_bridge_march: {
    demo: require("../../assets/exercises/glute-bridge-march-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/glute-bridge-march-dark-lime-thumb.webp"),
  },
  // Torso bent against the band. Standing tall is the other pose.
  band_side_bend: {
    demo: require("../../assets/exercises/band-side-bend-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-side-bend-dark-lime-thumb.webp"),
  },
  // Hips curled off the floor. Legs extended low is the other pose.
  reverse_crunch: {
    demo: require("../../assets/exercises/reverse-crunch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-crunch-dark-lime-thumb.webp"),
  },
  // Shoulders lifted, reaching toward one heel. The other side is the matching pose.
  heel_taps: {
    demo: require("../../assets/exercises/heel-taps-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/heel-taps-dark-lime-thumb.webp"),
  },
  // Hips high in the inverted V. The long plank is the other pose.
  downward_dog: {
    demo: require("../../assets/exercises/downward-dog-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/downward-dog-dark-lime-thumb.webp"),
  },
  // Bar locked out overhead. The bar at the shoulders is the other pose.
  overhead_press_ohp: {
    demo: require("../../assets/exercises/overhead-press-ohp-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/overhead-press-ohp-dark-lime-thumb.webp"),
  },
  // Bar at the stomach, elbows back. The bar on the floor is the start.
  pendlay_row: {
    demo: require("../../assets/exercises/pendlay-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/pendlay-row-dark-lime-thumb.webp"),
  },
  // Bar at the hip, elbow bent. Arm hanging is the open position.
  meadows_row: {
    demo: require("../../assets/exercises/meadows-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/meadows-row-dark-lime-thumb.webp"),
  },
  // Bar lowered toward the upper chest, elbows bent. Lockout is the open position.
  jm_press: {
    demo: require("../../assets/exercises/jm-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/jm-press-dark-lime-thumb.webp"),
  },
  // Hips driven up. Sitting with the hips low is the resting position.
  glute_bridge: {
    demo: require("../../assets/exercises/glute-bridge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/glute-bridge-dark-lime-thumb.webp"),
  },
  // Chin at the bar, elbows bent. The dead hang is the open position.
  chin_up: {
    demo: require("../../assets/exercises/chin-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/chin-up-dark-lime-thumb.webp"),
  },
  // Legs raised toward the bar. The hang with the legs down is the start.
  hanging_leg_raise: {
    demo: require("../../assets/exercises/hanging-leg-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hanging-leg-raise-dark-lime-thumb.webp"),
  },
  // Torso rotated to one side. The other side is the matching pose.
  russian_twist: {
    demo: require("../../assets/exercises/russian-twist-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/russian-twist-dark-lime-thumb.webp"),
  },
  // Toes lifted toward the shins. Heels down is the other pose.
  tibialis_raise: {
    demo: require("../../assets/exercises/tibialis-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/tibialis-raise-dark-lime-thumb.webp"),
  },
  // Hands and feet meet in the V. Lying long is the other pose.
  v_up: {
    demo: require("../../assets/exercises/v-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/v-up-dark-lime-thumb.webp"),
  },
  // Arm raised to the side. Arm down is the open position.
  cable_lateral_raise: {
    demo: require("../../assets/exercises/cable-lateral-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-lateral-raise-dark-lime-thumb.webp"),
  },
  // Rope at the face, elbows high. Arms long is the open position.
  face_pull: {
    demo: require("../../assets/exercises/face-pull-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/face-pull-dark-lime-thumb.webp"),
  },
  // Standing tall with the hips through. The hinge is the other pose.
  cable_pull_through: {
    demo: require("../../assets/exercises/cable-pull-through-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-pull-through-dark-lime-thumb.webp"),
  },
  // Rope lowered behind the head, elbows bent. Arms overhead is the other pose.
  cable_rope_oh_tricep_ext: {
    demo: require("../../assets/exercises/cable-rope-oh-tricep-ext-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-rope-oh-tricep-ext-dark-lime-thumb.webp"),
  },
  // Heels curled under the seat. Straight legs are the start.
  seated_leg_curl: {
    demo: require("../../assets/exercises/seated-leg-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/seated-leg-curl-dark-lime-thumb.webp"),
  },
  // Pads open, outer thighs working. Pads together is the start.
  hip_abductor_machine: {
    demo: require("../../assets/exercises/hip-abductor-machine-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hip-abductor-machine-dark-lime-thumb.webp"),
  },
  // Handles pressed overhead. Handles at the shoulders is the other pose.
  machine_shoulder_press: {
    demo: require("../../assets/exercises/machine-shoulder-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/machine-shoulder-press-dark-lime-thumb.webp"),
  },
  // Legs lifted in line with the torso. Legs hanging is the other pose.
  reverse_hyperextension: {
    demo: require("../../assets/exercises/reverse-hyperextension-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-hyperextension-dark-lime-thumb.webp"),
  },
  // Standing on the box. The lower step is the other pose.
  dumbbell_step_up: {
    demo: require("../../assets/exercises/dumbbell-step-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-step-up-dark-lime-thumb.webp"),
  },
  // Dumbbells lowered toward the chest, elbows bent. Arms long is the other pose.
  tate_press: {
    demo: require("../../assets/exercises/tate-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/tate-press-dark-lime-thumb.webp"),
  },
  // Bar at the shoulders, elbows bent. Arms long is the open position.
  ez_bar_preacher_curl: {
    demo: require("../../assets/exercises/ez-bar-preacher-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/ez-bar-preacher-curl-dark-lime-thumb.webp"),
  },
  // Feet and arms wide. Standing with the feet together is the other pose.
  jumping_jacks: {
    demo: require("../../assets/exercises/jumping-jacks-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/jumping-jacks-dark-lime-thumb.webp"),
  },
  // Arms out to the sides. The lower circle is the other pose.
  arm_circles: {
    demo: require("../../assets/exercises/arm-circles-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/arm-circles-dark-lime-thumb.webp"),
  },
  // Band at the face, elbows high. Arms long is the open position.
  band_face_pull: {
    demo: require("../../assets/exercises/band-face-pull-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-face-pull-dark-lime-thumb.webp"),
  },
  // Forearm rotated out. The forearm across the body is the start.
  band_external_rotation: {
    demo: require("../../assets/exercises/band-external-rotation-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-external-rotation-dark-lime-thumb.webp"),
  },
  // Hips driven up on one leg. Hips low is the resting position.
  single_leg_glute_bridge: {
    demo: require("../../assets/exercises/single-leg-glute-bridge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/single-leg-glute-bridge-dark-lime-thumb.webp"),
  },
  // Mid-step with the band stretched. Feet closer is the other pose.
  band_lateral_walk: {
    demo: require("../../assets/exercises/band-lateral-walk-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-lateral-walk-dark-lime-thumb.webp"),
  },
  // Static hollow-body hold.
  hollow_body_hold: {
    demo: require("../../assets/exercises/hollow-body-hold-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hollow-body-hold-dark-lime-thumb.webp"),
  },
  // Knee lifted out to the side. Both knees down is the start.
  fire_hydrant: {
    demo: require("../../assets/exercises/fire-hydrant-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/fire-hydrant-dark-lime-thumb.webp"),
  },
  // One knee driven forward. The other stride is the matching pose.
  mountain_climbers: {
    demo: require("../../assets/exercises/mountain-climbers-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/mountain-climbers-dark-lime-thumb.webp"),
  },
  // Top leg lifted. Legs stacked is the other pose.
  side_lying_leg_raise: {
    demo: require("../../assets/exercises/side-lying-leg-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/side-lying-leg-raise-dark-lime-thumb.webp"),
  },
  // Shared with cable_rope_oh_tricep_ext: same overhead elbow path.
  overhead_tricep_extension: {
    demo: require("../../assets/exercises/cable-rope-oh-tricep-ext-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cable-rope-oh-tricep-ext-dark-lime-thumb.webp"),
  },
  // Shared with bodyweight_squat: same squat shape, pulsed in the hole.
  bodyweight_squat_pulse: {
    demo: require("../../assets/exercises/bodyweight-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bodyweight-squat-dark-lime-thumb.webp"),
  },
  // Shared with reverse_lunge: same split stance, pulsed at the bottom.
  reverse_lunge_pulse: {
    demo: require("../../assets/exercises/reverse-lunge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-lunge-dark-lime-thumb.webp"),
  },
  // Shared with jump_rope: same small bounce under the rope.
  jump_rope_easy_bounce: {
    demo: require("../../assets/exercises/jump-rope-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/jump-rope-dark-lime-thumb.webp"),
  },
  // Shared with bird_dog: same opposite arm and leg reach, held long.
  bird_dog_hold: {
    demo: require("../../assets/exercises/bird-dog-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bird-dog-dark-lime-thumb.webp"),
  },
  // Shared with hollow_body_hold: same hollow shape, rocked gently.
  hollow_rock: {
    demo: require("../../assets/exercises/hollow-body-hold-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hollow-body-hold-dark-lime-thumb.webp"),
  },
  // Shared with dead_bug: same tabletop start, opposite arm and knee meet.
  dead_bug_cross: {
    demo: require("../../assets/exercises/dead-bug-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dead-bug-dark-lime-thumb.webp"),
  },
  // Dumbbell at the shoulder, elbow bent. Arm hanging is the open position.
  db_alternate_bicep_curl: {
    demo: require("../../assets/exercises/db-alternate-bicep-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/db-alternate-bicep-curl-dark-lime-thumb.webp"),
  },
  // Upper arms on the floor, elbows bent. Lockout is the open position.
  floor_press: {
    demo: require("../../assets/exercises/floor-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/floor-press-dark-lime-thumb.webp"),
  },
  // Handle at the upper chest, elbows down. Arms overhead is the open position.
  v_bar_pulldown: {
    demo: require("../../assets/exercises/v-bar-pulldown-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/v-bar-pulldown-dark-lime-thumb.webp"),
  },
  // Arm raised to the side while leaning away. Arm down is the open position.
  egyptian_cable_lateral_raise: {
    demo: require("../../assets/exercises/egyptian-cable-lateral-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/egyptian-cable-lateral-raise-dark-lime-thumb.webp"),
  },
  // Bar at the chest, elbows bent. Arms down is the open position.
  reverse_barbell_curl: {
    demo: require("../../assets/exercises/reverse-barbell-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-barbell-curl-dark-lime-thumb.webp"),
  },
  // Bar at the shoulders, elbows bent. Arms hanging is the open position.
  spider_curl: {
    demo: require("../../assets/exercises/spider-curl-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/spider-curl-dark-lime-thumb.webp"),
  },
  // Body lowered in a straight line. The upright hold is the other pose.
  dragon_flag: {
    demo: require("../../assets/exercises/dragon-flag-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dragon-flag-dark-lime-thumb.webp"),
  },
  // Heel kicked toward the glute. The other stride is the matching pose.
  butt_kicks: {
    demo: require("../../assets/exercises/butt-kicks-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/butt-kicks-dark-lime-thumb.webp"),
  },
  // Opposite knee marched up. The other stride is the matching pose.
  march_in_place: {
    demo: require("../../assets/exercises/march-in-place-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/march-in-place-dark-lime-thumb.webp"),
  },
  // Hands walked out to a plank. Standing hinged is the other pose.
  inchworms: {
    demo: require("../../assets/exercises/inchworms-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/inchworms-dark-lime-thumb.webp"),
  },
  // Opposite knee marched up with the trunk braced. The other stride is the matching pose.
  standing_march_brace: {
    demo: require("../../assets/exercises/standing-march-brace-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/standing-march-brace-dark-lime-thumb.webp"),
  },
  // Landing on one leg. The other side is the matching pose.
  skater_hops: {
    demo: require("../../assets/exercises/skater-hops-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/skater-hops-dark-lime-thumb.webp"),
  },
  // Hands walked out to a plank. Standing hinged is the start.
  inchworm_walk: {
    demo: require("../../assets/exercises/inchworm-walk-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/inchworm-walk-dark-lime-thumb.webp"),
  },
  // Top arm opened across the body. Arms stacked in front is the other pose.
  open_books: {
    demo: require("../../assets/exercises/open-books-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/open-books-dark-lime-thumb.webp"),
  },
  // Arm pulled across the chest. The arm at the side is the other pose.
  cross_body_shoulder_stretch: {
    demo: require("../../assets/exercises/cross-body-shoulder-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cross-body-shoulder-stretch-dark-lime-thumb.webp"),
  },
  // Shoulder blades squeezed together. Spread apart is the other pose.
  scapular_push_up: {
    demo: require("../../assets/exercises/scapular-push-up-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/scapular-push-up-dark-lime-thumb.webp"),
  },
  // Extra push at the top of the plank. The lowered push-up is another pose.
  push_up_plus: {
    demo: require("../../assets/exercises/push-up-plus-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/push-up-plus-dark-lime-thumb.webp"),
  },
  // Band pulled apart. Hands together is the other pose.
  band_pull_aparts: {
    demo: require("../../assets/exercises/band-pull-aparts-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-pull-aparts-dark-lime-thumb.webp"),
  },
  // Band passed overhead. Band in front of the thighs is the start.
  band_dislocates: {
    demo: require("../../assets/exercises/band-dislocates-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-dislocates-dark-lime-thumb.webp"),
  },
  // Band passed behind the back. Band in front of the thighs is the start.
  band_pass_through: {
    demo: require("../../assets/exercises/band-pass-through-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-pass-through-dark-lime-thumb.webp"),
  },
  // Hips circled to one side. The opposite side of the circle is another pose.
  hip_circles: {
    demo: require("../../assets/exercises/hip-circles-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hip-circles-dark-lime-thumb.webp"),
  },
  // Leg swung forward. The back swing is the other pose.
  leg_swings: {
    demo: require("../../assets/exercises/leg-swings-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/leg-swings-dark-lime-thumb.webp"),
  },
  // Pelvis tucked and shifted forward. The taller kneel is the other pose.
  hip_flexor_stretch: {
    demo: require("../../assets/exercises/hip-flexor-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/hip-flexor-stretch-dark-lime-thumb.webp"),
  },
  // Deep sit onto one leg. The wide standing stance is the other pose.
  cossack_squat: {
    demo: require("../../assets/exercises/cossack-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cossack-squat-dark-lime-thumb.webp"),
  },
  // Torso bent to one side. Standing tall is the other pose.
  standing_side_bend: {
    demo: require("../../assets/exercises/standing-side-bend-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/standing-side-bend-dark-lime-thumb.webp"),
  },
  // One hand tapping the opposite shoulder. Both hands down is the other pose.
  plank_shoulder_tap: {
    demo: require("../../assets/exercises/plank-shoulder-tap-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/plank-shoulder-tap-dark-lime-thumb.webp"),
  },
  // Hinge forward over the crossed ankle. Sitting tall is the other pose.
  figure_4_stretch: {
    demo: require("../../assets/exercises/figure-4-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/figure-4-stretch-dark-lime-thumb.webp"),
  },
  // Torso rotated toward the bent knee. Facing forward is the other pose.
  seated_spinal_twist: {
    demo: require("../../assets/exercises/seated-spinal-twist-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/seated-spinal-twist-dark-lime-thumb.webp"),
  },
  // Lunge with the torso rotated. Standing tall is the other pose.
  lunge_with_rotation: {
    demo: require("../../assets/exercises/lunge-with-rotation-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/lunge-with-rotation-dark-lime-thumb.webp"),
  },
  // Hips sat back with the arms reached forward. All fours is the other pose.
  band_lat_stretch: {
    demo: require("../../assets/exercises/band-lat-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-lat-stretch-dark-lime-thumb.webp"),
  },
  // Hinge: hips back, torso inclined. Standing is the other pose.
  bodyweight_good_morning: {
    demo: require("../../assets/exercises/bodyweight-good-morning-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/bodyweight-good-morning-dark-lime-thumb.webp"),
  },
  // Deep squat against the band. Standing is the other pose.
  band_squat: {
    demo: require("../../assets/exercises/band-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-squat-dark-lime-thumb.webp"),
  },
  // Lower back pressed into the floor. The resting curve is the other pose.
  pelvic_tilt: {
    demo: require("../../assets/exercises/pelvic-tilt-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/pelvic-tilt-dark-lime-thumb.webp"),
  },
  // Hands pressed forward against the band. Hands at the chest is the other pose.
  band_pallof_press: {
    demo: require("../../assets/exercises/band-pallof-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-pallof-press-dark-lime-thumb.webp"),
  },
  // Opposite arm and leg extended while holding the band. Tabletop is the other pose.
  band_dead_bug: {
    demo: require("../../assets/exercises/band-dead-bug-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/band-dead-bug-dark-lime-thumb.webp"),
  },
  // Head tilted toward one shoulder. Upright is the other pose.
  neck_side_stretch: {
    demo: require("../../assets/exercises/neck-side-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/neck-side-stretch-dark-lime-thumb.webp"),
  },
  // Back rounded on all fours. Neutral spine is the other pose.
  cat_stretch_reach: {
    demo: require("../../assets/exercises/cat-stretch-reach-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/cat-stretch-reach-dark-lime-thumb.webp"),
  },
  // Static standing knee hug.
  knee_hugs: {
    demo: require("../../assets/exercises/knee-hugs-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/knee-hugs-dark-lime-thumb.webp"),
  },
  // Static wrist flexor stretch, palm up.
  wrist_flexor_stretch: {
    demo: require("../../assets/exercises/wrist-flexor-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/wrist-flexor-stretch-dark-lime-thumb.webp"),
  },
  // Static wrist extensor stretch, fingers pointing down.
  wrist_extensor_stretch: {
    demo: require("../../assets/exercises/wrist-extensor-stretch-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/wrist-extensor-stretch-dark-lime-thumb.webp"),
  },
};

/** Animated demo for a library exercise, or null if none yet. */
export function exerciseMediaSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.demo ?? null;
}

/** Representative-pose thumbnail for cards / lists, or null if none yet. */
export function exerciseThumbSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.thumb ?? null;
}
