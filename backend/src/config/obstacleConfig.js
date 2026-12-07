export const OBSTACLE_PRESETS = [
  {
    key: "doom_scrolling",
    name: "Doom-Scrolling",
    category: "digital",
    blurb: "Reels, Shorts, TikTok & endless feeds pulling away your evening.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "I want to open Reels, Shorts, or TikTok", action: "drink a glass of water and surf the urge for 10 minutes" },
      { trigger: "I catch myself scrolling after 10 pm", action: "put my phone across the room and read 2 pages" },
    ],
  },
  {
    key: "procrastination",
    name: "Procrastination",
    category: "execution",
    blurb: "Waiting for the right mood before starting meaningful work.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "a task feels too heavy to begin", action: "shrink it to a 2-minute first step" },
      { trigger: "I stall for more than 5 minutes", action: "start a 15-minute focus timer with zero pressure" },
    ],
  },
  {
    key: "avoidance",
    name: "Avoidance",
    category: "emotional",
    blurb: "Dodging uncomfortable, ambiguous, or intimidating tasks.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "I feel resistance or dread around a task", action: "break it into 3 tiny steps and do only step 1" },
      { trigger: "I want to switch to busywork instead", action: "name what feels unclear and work on it for 2 minutes" },
    ],
  },
  {
    key: "laziness",
    name: "Low Energy & Inertia",
    category: "energy",
    blurb: "Couch lock, sluggish mornings, and low activation energy.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "I feel too drained to start", action: "stand up, stretch for 60 seconds, and complete one tiny step" },
      { trigger: "I want to lie down and scroll", action: "take 5 slow breaths and set a 10-minute timer" },
    ],
  },
  {
    key: "distraction",
    name: "Phone & Distraction",
    category: "digital",
    blurb: "Constant pickups, notifications, and tab-hopping.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "I reach for my phone mid-task", action: "flip it face-down in another room until the focus block ends" },
      { trigger: "a new tab tempts me", action: "jot the thought in notes and return to my current step" },
    ],
  },
  {
    key: "perfectionism",
    name: "Perfectionism",
    category: "mindset",
    blurb: "Over-polishing or delaying until conditions feel flawless.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "I hesitate because it won't be perfect", action: "build an intentionally rough version in 10 minutes" },
      { trigger: "I keep tweaking tiny details", action: "ship the core piece first and refine later" },
    ],
  },
  {
    key: "custom",
    name: "Custom Obstacle",
    category: "custom",
    blurb: "Define your own friction pattern and fight it daily.",
    defaultHp: 100,
    defaultIfThen: [
      { trigger: "this urge shows up", action: "pause, take 3 deep breaths, and do one 2-minute step" },
    ],
  },
];

export const OBSTACLE_KEYS = OBSTACLE_PRESETS.map((p) => p.key);

export const HP_DAMAGE = {
  urgeSurf: 25,
  focusByMinutes: {
    15: 20,
    25: 30,
    50: 50,
    default: 25,
  },
  starterStep: 15,
  taskCompleted: 20,
  comebackRecovery: 20,
  dailyCheckIn: 10,
};

export const XP_REWARDS = {
  urgeSurf: 25,
  focusByMinutes: {
    15: 18,
    25: 30,
    50: 55,
    default: 25,
  },
  starterStep: 10,
  dailyCheckIn: 15,
  comebackFastRecovery: 25,
  obstacleDefeatBonus: 35,
};

export const LIMITS_AND_COOLDOWNS = {
  urgeSurfDurationSeconds: 600,
  urgeSurfMinElapsedSeconds: 540,
  urgeSurfCooldownMinutes: 5,
  urgeSurfDailyCap: 4,

  focusAllowedMinutes: [15, 25, 50],
  focusMinCompletionRatio: 0.8,
  focusCooldownMinutes: 2,
  focusDailyCap: 8,

  starterStepDailyCap: 6,
  dailyCheckInCap: 1,
  comebackDailyCap: 3,
  recoveryWindowMinutes: 60,
};

export const STREAK_FREEZE = {
  initialFreezes: 1,
  maxFreezes: 2,
  earnEveryStreakDays: 7,
};

export const FEATURE_FLAGS = {
  enableAiMicroSteps: () => process.env.ENABLE_AI_MICROSTEPS === "true",
};

export const OBSTACLE_BADGES = [
  { key: "first_blood", name: "First Blood", blurb: "Defeat your first obstacle", icon: "🗡" },
  { key: "urge_surfer", name: "Urge Surfer", blurb: "Complete 5 urge surf sessions", icon: "🌊" },
  { key: "comeback_kid", name: "Comeback Kid", blurb: "Get back on track within 1 hour of a slip", icon: "⚡" },
  { key: "clear_path_7", name: "7-Day Clear Path", blurb: "Hold a 7-day streak with Obstacle Slayer", icon: "🛤" },
];
