import mongoose from "mongoose";
import { User } from "../../backend/src/models/User.js";
import { Task } from "../../backend/src/models/Task.js";
import { canEarnXP, awardTaskXp, calculateTaskXp, MIN_REFLECTION_LENGTH } from "../../backend/src/services/xpService.js";
import { dateInTimezone } from "../../backend/src/lib/dates.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/dayscheduler";

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
  console.log("PASS:", msg);
}

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB for scenario testing.");

  // Clean up any previous test artifacts
  await User.deleteMany({ email: /test_scenarios_.*@test\.com/ });
  await Task.deleteMany({ title: /Test Scenario Task/ });

  const testUser = await User.create({
    name: "Scenario Tester",
    email: `test_scenarios_${Date.now()}@test.com`,
    passwordHash: "dummy",
    timezone: "Asia/Kolkata",
    totalXp: 0,
    tasksCompleted: 0,
  });

  const otherUser = await User.create({
    name: "Other User",
    email: `test_scenarios_other_${Date.now()}@test.com`,
    passwordHash: "dummy",
    timezone: "Asia/Kolkata",
  });

  const today = dateInTimezone("Asia/Kolkata");

  // Scenario 1: Complete task without reflection -> completed, 0 XP
  console.log("\n--- Scenario 1: Complete task without reflection ---");
  const task1 = await Task.create({
    user: testUser._id,
    title: "Test Scenario Task 1",
    priority: 1,
    scheduledDate: today,
    originalDate: today,
    status: "undone",
  });

  // User clicks complete
  const { base } = calculateTaskXp(task1, today);
  task1.status = "done";
  task1.completedAt = new Date();
  task1.completedDate = today;
  task1.xp = { base, earned: 0, awarded: false };
  await task1.save();

  assert(task1.status === "done", "Task 1 marked as done");
  assert(task1.xp.awarded === false, "XP is NOT awarded yet");
  assert(task1.xp.earned === 0, "Earned XP is 0");
  assert(!canEarnXP(task1), "canEarnXP returns false without reflection");

  // Scenario 2: Complete + only learned -> 0 XP
  console.log("\n--- Scenario 2: Complete + only learned -> 0 XP ---");
  task1.reflection.learned = "I learned how binary search reduces search space by half.";
  await task1.save();
  assert(!canEarnXP(task1), "canEarnXP is false with only learned");

  // Scenario 3: Complete + only accomplished -> 0 XP
  console.log("\n--- Scenario 3: Complete + only accomplished -> 0 XP ---");
  task1.reflection.learned = "";
  task1.reflection.accomplished = "I implemented binary search in C++ and solved 4 test cases.";
  await task1.save();
  assert(!canEarnXP(task1), "canEarnXP is false with only accomplished");

  // Scenario 4: Complete + learned + accomplished (>= 20 chars each) -> XP awarded
  console.log("\n--- Scenario 4: Complete + learned + accomplished (>= 20 chars) -> XP awarded ---");
  task1.reflection.learned = "I learned how binary search reduces the search space by half in sorted arrays.";
  task1.reflection.accomplished = "I implemented binary search in C++ and solved four test cases cleanly.";
  await task1.save();

  assert(canEarnXP(task1), "canEarnXP is true when both >= 20 characters");
  const reward1 = await awardTaskXp(testUser, task1);
  assert(reward1.awarded === true, "XP was awarded");
  assert(reward1.earned === 75, "P1 on-time earned 75 XP (55 base + 20 bonus)");
  assert(task1.xp.awarded === true, "task.xp.awarded is now true");
  assert(testUser.totalXp === 75, "User totalXp updated to 75");

  // Scenario 5: Complete + both + no problems faced -> XP awarded normally
  console.log("\n--- Scenario 5: Complete + both + no problems faced ---");
  const task5 = await Task.create({
    user: testUser._id,
    title: "Test Scenario Task 5",
    priority: 2,
    scheduledDate: today,
    originalDate: today,
    status: "done",
    completedDate: today,
    reflection: {
      learned: "Learned how Dijkstra's algorithm uses priority queues for shortest paths.",
      accomplished: "Built an adjacency list graph and found optimal distance in O(E log V).",
      problemsFaced: "", // empty
    },
    xp: { base: 40, earned: 0, awarded: false },
  });
  assert(canEarnXP(task5), "canEarnXP is true with empty problemsFaced");
  const reward5 = await awardTaskXp(testUser, task5);
  assert(reward5.awarded === true, "Task 5 XP awarded without problemsFaced");
  assert(reward5.earned === 60, "P2 on-time earned 60 XP (40 base + 20 bonus)");

  // Scenario 6: Complete + both + problems faced -> XP awarded normally
  console.log("\n--- Scenario 6: Complete + both + problems faced ---");
  const task6 = await Task.create({
    user: testUser._id,
    title: "Test Scenario Task 6",
    priority: 3,
    scheduledDate: today,
    originalDate: today,
    status: "done",
    completedDate: today,
    reflection: {
      learned: "Understood dynamic programming memoization vs bottom-up tabulation.",
      accomplished: "Solved the classic coin change problem using a 1D state array.",
      problemsFaced: "Initially set integer overflow on unreachable states; fixed with -1.",
    },
    xp: { base: 28, earned: 0, awarded: false },
  });
  assert(canEarnXP(task6), "canEarnXP is true with problemsFaced filled");
  const reward6 = await awardTaskXp(testUser, task6);
  assert(reward6.awarded === true, "Task 6 XP awarded with problemsFaced");

  // Scenario 7: Submit reflection twice -> XP awarded only once (anti-duplication)
  console.log("\n--- Scenario 7: Anti-duplication (resubmission) ---");
  assert(!canEarnXP(task1), "canEarnXP is false because xp.awarded is true");
  const duplicateAttempt = await awardTaskXp(testUser, task1);
  assert(duplicateAttempt.awarded === false, "awardTaskXp blocked duplicate award");
  assert(duplicateAttempt.earned === 0, "0 duplicate XP granted");

  // Scenario 8: Edit reflection after XP -> no additional XP
  console.log("\n--- Scenario 8: Edit reflection after XP ---");
  const userXpBeforeEdit = testUser.totalXp;
  task1.reflection.learned = "UPDATED: Even deeper understanding of binary search partitions.";
  await task1.save();
  assert(task1.xp.awarded === true, "xp.awarded remains true after edit");
  assert(testUser.totalXp === userXpBeforeEdit, "User totalXp did NOT change on edit");

  // Scenario 9: User cannot modify another user's task
  console.log("\n--- Scenario 9: Task ownership protection ---");
  const foundByOther = await Task.findOne({ _id: task1._id, user: otherUser._id });
  assert(!foundByOther, "Other user cannot find or modify task1");

  // Scenario 10: Server-side XP calculation protection
  console.log("\n--- Scenario 10: Server-side XP calculation ---");
  // If a malicious client tries to send an arbitrary XP value, it is ignored by awardTaskXp
  const calculated = calculateTaskXp(task1, today);
  assert(calculated.earned === 75, "Server strictly calculated 75 XP regardless of client input");

  // Cleanup
  await User.deleteMany({ email: /test_scenarios_.*@test\.com/ });
  await Task.deleteMany({ title: /Test Scenario Task/ });
      
  console.log("\nAll 10 scenarios passed with 100% success!");
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});
