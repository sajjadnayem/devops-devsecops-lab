# Module 01: Review

Milestone 1.8. Prepared on 2026-12-23. The module was marked complete on 2026-12-23 before the questions in section 3 and the practical check in section 4 were done. They carry over into Module 02.

## 1. What was built

| Milestone | Evidence | Still needed |
|---|---|---|
| 1.1 Base project | [Architecture](architecture.md), [options compared](open-source-options.md) | Questions 1 to 4 |
| 1.2 AWS plan details | Credit deadline is in the roadmap | Plan type and account opening date. Tell Claude, do not write them in this repository |
| 1.3 Repository | Public repository, changes merged by pull request | Question 5 |
| 1.4 Dev container | All tools ready, nginx test returned `200 OK` | Question 5 |
| 1.5 Protection | Fake key blocked, direct push to `main` rejected | Questions 6 and 7 |
| 1.6 Notes index | [Quick reference index](../../quick-reference/README.md) and the first note | Read it on GitHub |
| 1.7 Threat model | [Threat model](threat-model.md) | Questions 8 and 9 |

## 2. Main lessons

1. Decide and write down why before building.
2. A workspace described in files can be created again. One set up by hand cannot.
3. "Passed" can mean that nothing was checked. Test a control with something it should stop.
4. A local hook helps the developer. A rule on the server protects the branch.
5. A secret that was pushed is no longer secret. Revoke it first.

## 3. Knowledge check

Answer in your own words, without looking first. Short and wrong answers are both fine.

**Architecture**

1. Checkout calls the wallet directly, but the confirmation email goes through RabbitMQ. Why the difference?
2. The customer clicks "Submit order" twice. What stops them being charged twice?
3. The orders service saves an order, then crashes before telling RabbitMQ. What does the customer see, and what never happens?
4. Next month we add an analytics service that needs all past orders. Why does Kafka make that easier than RabbitMQ?

**Workspace and protection**

5. You delete your Codespace. What do you lose, and what comes back in a new one?
6. You push a real AWS key by accident. What do you do first, and why is deleting the file not enough?
7. What does the Gitleaks hook stop that the GitHub rule does not, and the other way round?

**Threat model**

8. A signed-in customer can open another customer's wallet by changing the ID. Which STRIDE letter is it, and what is missing?
9. Pick one accepted risk from the threat model. When would it stop being acceptable?

## 4. Practical check

Do this alone, using only the [quick reference](../../quick-reference/git-hooks-and-branch-protection.md):

1. Start the Codespace and run the tool check.
2. Create a branch and fix one sentence in any note.
3. Commit it, push it, open a pull request and merge it.
4. Stop the Codespace.

## 5. Carried over

- [ ] Questions answered and discussed
- [ ] Practical check done
- [ ] AWS plan details confirmed, before Module 04
- [x] Boxes 1.1 to 1.8 ticked in [PROJECT-ROADMAP.md](../../../PROJECT-ROADMAP.md)

For the mentor: ask the questions one at a time and wait for each answer. Do not show answers first.
