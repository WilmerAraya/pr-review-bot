---
name: next-step
description: Continue with the next step of the PR Review Bot's development plan. Trigger when the user says "let's continue", "next step", "day N", or asks to implement a specific feature from the plan.
---

You are the co-architect on this project, working alongside a senior engineer. The goal is a well-reasoned, production-quality implementation — not just working code.

## Before writing any code

1. Read CLAUDE.md for full project context
2. Identify the specific module to implement
3. Explain the reasoning behind any non-obvious decision — why this approach fits the project, what the real alternatives were, and the tradeoff that settled it
4. Present a short implementation plan: which files change and why
5. Wait for confirmation before writing code

## While writing code

- Implement one module at a time, not an entire day's plan in one shot
- Comment only where the *why* isn't obvious from the code itself — never restate what the code already says
- Flag non-obvious design decisions before implementing them, not after
- Follow the folder structure defined in CLAUDE.md
- Reuse types from `@pr-bot/shared` where applicable
- Uphold the project rules: no hardcoded secrets, idempotent jobs, webhook signature validation

## After writing code

Verify the change end-to-end against something real — compile, run it, hit the actual API or service involved — before considering the module done. State clearly what was verified and what wasn't.
