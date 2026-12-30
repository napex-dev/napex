---
name: ticket
description: Work one issue of napex-dev/napex to a green pull request, in phases that each get a fresh agent. Use when handed an issue number to build that changes what Apex, a flow or the org does at runtime.
argument-hint: "<issue number>"
---

# Ticket

A long session reads its whole context again on every turn, so one ticket is three short contexts: a **probe** that asks the org, a **builder** that makes Napex answer the same, and you. You are the **lead**: your context holds the brief, the rule and two reports.

`npm run -s ticket` lists the commands. Each prints a short report, so read it whole. They go by the cases this worktree adds or changes, so nobody writes a filter.

A compile rule whose inputs can be listed is a hunt: use the skill `hunt` instead.

## 1. Start

Enter a worktree with `EnterWorktree`, named `issue-<number>`. In it:

`npm run -s ticket -- start <number>`

It claims the issue, installs the worktree and prints the **brief**: the issue, the recipes to read, the files the issue names, the design notes on them and the cases that already ask about it.

Done when the brief is printed and its first line says `claimed`.

## 2. Probe

A flow issue whose brief shows every question asked, none of them unasked or malformed, needs no probe: read the rule from `npm run -s flow-hunt -- compare <number>` and go to step 3.

Dispatch one agent on the model `sonnet`, with a prompt of three things: the absolute path of [probe.md](probe.md), the absolute path of the worktree, and the issue number.

Done when its report gives the rule and the count of red cases. With no red case and no open question, Napex already matches: go to step 4 with the recordings alone.

## 3. Build

Dispatch a fresh agent on the model `opus`, with a prompt of four things: the absolute path of [build.md](build.md), the absolute path of the worktree, the issue number, and the probe's rule, word for word.

One builder at a time. A builder that returns unfinished is followed by a fresh one with its report. A builder that needs an answer nobody recorded is followed by a fresh probe with its question.

Done when a builder reports `green`.

## 4. Close

1. `npm run -s ticket -- green`, once, by you. It ends in `green`.
2. **Review** with the skill `mattpocock-skills:code-review`, fixed point `origin/main`: it runs a Standards and a Spec review side by side. Hand the findings that hold to a fresh builder, and run `green` again. Done when each finding is fixed, or named in the pull request with the reason it stays.
3. `npm run suites`, once, as a background command.
4. Push, and open the pull request with the `/mattpocock-skills:pr` skill. Its body closes the issue with `Closes #<number>` and gives the rule and each cause left.
5. `npm run -s ticket -- ci` as a background command. On `CI failed`, hand its output to a fresh builder, and push again.

Done when it prints `CI passed`. Each cause left becomes an issue.
