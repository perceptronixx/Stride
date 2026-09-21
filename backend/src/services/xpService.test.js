import { canEarnXP, calculateTaskXp, MIN_REFLECTION_LENGTH } from "./xpService.js";

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    process.exit(1);
  }
  console.log("PASS:", message);
}

console.log("Testing XP Service Logic...");

// Scenario 1: Complete task without reflection -> canEarnXP is false
const taskNoReflection = {
  status: "done",
  reflection: { learned: "", accomplished: "", problemsFaced: "" },
  xp: { awarded: false, earned: 0 },
};
assert(!canEarnXP(taskNoReflection), "Task without reflection cannot earn XP");

// Scenario 2: Complete + only learned -> canEarnXP is false
const taskOnlyLearned = {
  status: "done",
  reflection: {
    learned: "I learned how binary search reduces the search space by half and requires sorted data.",
    accomplished: "",
    problemsFaced: "",
  },
  xp: { awarded: false, earned: 0 },
};
assert(!canEarnXP(taskOnlyLearned), "Task with only learned cannot earn XP");

// Scenario 3: Complete + only accomplished -> canEarnXP is false
const taskOnlyAccomplished = {
  status: "done",
  reflection: {
    learned: "",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "",
  },
  xp: { awarded: false, earned: 0 },
};
assert(!canEarnXP(taskOnlyAccomplished), "Task with only accomplished cannot earn XP");

// Scenario 4: Complete + learned < 20 chars -> canEarnXP is false
const taskShortLearned = {
  status: "done",
  reflection: {
    learned: "Short note",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "",
  },
  xp: { awarded: false, earned: 0 },
};
assert(!canEarnXP(taskShortLearned), "Task with learned < 20 chars cannot earn XP");

// Scenario 5: Complete + both >= 20 chars, problems empty -> canEarnXP is TRUE
const taskValidNoProblems = {
  status: "done",
  reflection: {
    learned: "I learned how binary search reduces the search space by half and requires sorted data.",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "",
  },
  xp: { awarded: false, earned: 0 },
};
assert(canEarnXP(taskValidNoProblems), "Task with both required fields and no problems can earn XP");

// Scenario 6: Complete + both >= 20 chars, problems provided -> canEarnXP is TRUE
const taskValidWithProblems = {
  status: "done",
  reflection: {
    learned: "I learned how binary search reduces the search space by half and requires sorted data.",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "I initially struggled with duplicate edge cases.",
  },
  xp: { awarded: false, earned: 0 },
};
assert(canEarnXP(taskValidWithProblems), "Task with both required fields and problems can earn XP");

// Scenario 7: xp.awarded is already true -> canEarnXP is FALSE (Anti-duplication)
const taskAlreadyAwarded = {
  status: "done",
  reflection: {
    learned: "I learned how binary search reduces the search space by half and requires sorted data.",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "Edge cases.",
  },
  xp: { awarded: true, earned: 75 },
};
assert(!canEarnXP(taskAlreadyAwarded), "Task with xp.awarded === true cannot earn XP again");

// Scenario 8: Task is undone -> canEarnXP is FALSE
const taskUndone = {
  status: "undone",
  reflection: {
    learned: "I learned how binary search reduces the search space by half and requires sorted data.",
    accomplished: "I implemented binary search in C++ and solved four problems successfully.",
    problemsFaced: "",
  },
  xp: { awarded: false, earned: 0 },
};
assert(!canEarnXP(taskUndone), "Undone task cannot earn XP");

// Scenario 9: XP Calculation on-time bonus
const p1TaskOnTime = { priority: 1, carryoverCount: 0, originalDate: "2026-09-06" };
const p1Calculated = calculateTaskXp(p1TaskOnTime, "2026-09-06");
assert(p1Calculated.base === 55, "P1 base XP is 55");
assert(p1Calculated.earned === 75, "P1 on-time clear gets 55 + 20 = 75 XP");
assert(p1Calculated.onTime === true, "Task marked on time");

console.log("All XP service unit tests passed successfully!");
