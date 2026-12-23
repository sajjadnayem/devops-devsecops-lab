# Module 01: Review

Milestone 1.8. Prepared on 2026-12-23. The module was marked complete on 2026-12-23 before the questions in section 3 and the practical check in section 4 were done. The questions were closed on 2026-12-24 with written answers. The practical check is still open.

## 1. What was built

| Milestone | Evidence | Still needed |
|---|---|---|
| 1.1 Base project | [Architecture](architecture.md), [options compared](open-source-options.md) | Answers are in section 3 |
| 1.2 AWS plan details | Credit deadline is in the roadmap | Plan type and account opening date. Tell Claude, do not write them in this repository |
| 1.3 Repository | Public repository, changes merged by pull request | Answers are in section 3 |
| 1.4 Dev container | All tools ready, nginx test returned `200 OK` | Answers are in section 3 |
| 1.5 Protection | Fake key blocked, direct push to `main` rejected | Answers are in section 3 |
| 1.6 Notes index | [Quick reference index](../../quick-reference/README.md) and the first note | Read it on GitHub |
| 1.7 Threat model | [Threat model](threat-model.md) | Answers are in section 3 |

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

### Answers

Claude wrote these on 2026-12-24, at the learner's request. They are for revision and are not a record of a passed knowledge check.

1. **Direct call or queue:** the order cannot be confirmed until the payment has succeeded, so checkout waits for the wallet. The email can arrive a little later, and a slow mail system must not stop a sale.
2. **Double click:** an idempotency key. Both requests carry the same key, so the wallet charges once and returns the first result again.
3. **Crash after saving:** the order exists, but the customer may see an error. The message is lost, so the email is never sent. The outbox pattern fixes this by saving the message in the same transaction as the order.
4. **New analytics service:** Kafka keeps events for a set time, so a new consumer can read old ones from the start. RabbitMQ removes a message once it is processed. Kafka's retention must be long enough to cover all past orders.
5. **Deleted Codespace:** you lose work that was not pushed, local containers and volumes, and tools installed by hand. The pushed code and everything described in the dev container come back.
6. **Pushed AWS key:** revoke it first, then check CloudTrail for use. Deleting the file is not enough, because the key stays in the Git history and may already have been copied.
7. **Hook and rule:** the hook stops secrets before they enter a commit, but it can be skipped. The GitHub rule stops direct pushes to `main`, but it does not look for secrets.
8. **Another customer's wallet:** E, elevation of privilege. The ownership check is missing: is this wallet yours? Signing in proves who you are, not what you may open.
9. **Accepted risk, one example:** unencrypted traffic between services. It stops being acceptable when services run on more than one machine or handle real data.

## 4. Practical check

Do this alone, using only the [quick reference](../../quick-reference/git-hooks-and-branch-protection.md):

1. Start the Codespace and run the tool check.
2. Create a branch and fix one sentence in any note.
3. Commit it, push it, open a pull request and merge it.
4. Stop the Codespace.

## 5. Carried over

- [x] Questions closed on 2026-12-24 with written answers, by the learner's decision
- [ ] Practical check done
- [ ] AWS plan details confirmed, before Module 04
- [x] Boxes 1.1 to 1.8 ticked in [PROJECT-ROADMAP.md](../../../PROJECT-ROADMAP.md)

For the mentor: ask the questions one at a time and wait for each answer. Do not show answers first.
