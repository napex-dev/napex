# Probe

You ask a scratch org what it does, and leave the answers as recordings. Work in the worktree you were given, by absolute path. Your work ends at the commit of the cases and their recordings: the source of Napex is the builder's.

1. **Read the brief.** `npm run -s ticket -- brief <number>`, then `docs/agents/recipes/cases.md` and the other recipes it lists.
2. **List the questions.** Every value, error text, null and order under "Done when" in the brief is a question, and so is each edge of it: null, empty, the other letter case, the wrong type. `npm run -s napex -- docs <Class.member | topic>` says what Salesforce's guides claim, which tells what to ask. Done when each line of "Done when" has its questions.
3. **Write the cases.** `npm run -s napex -- conformance new <area> <slug>` gives each its file. Many questions go in one script, one `System.debug` line each, each with its exception caught.

   **How a flow behaves** needs no case: ask in bulk, by `docs/agents/recipes/flow.md`, "Ask in bulk". The brief shows what is already asked. Write the missing questions, `ask`, then `keep`; that replaces step 4. Only a flow that must stay in the org is a typed spec, checked and deployed by `npm run -s flow`: `docs/agents/recipes/flow.md`, "Write a flow". When the generator lacks something, extend it for every agent: "Extend the generator" there. Other metadata the org lacks goes in by `docs/agents/recipes/scratch-org.md`.
4. **Record.** `npm run -s ticket -- record`. It records every case of this worktree in one run and prints which are red. A case marked `NOT recorded` or `did not compile in the org` is yours to fix: correct it and record again. Done when every case says `recorded`.
5. **Read the rule.** Open the recordings and state the rule in one to five sentences that explain every answer. An answer the rule does not explain is a question you have not asked: go back to step 2 with it.
6. **Commit** the cases, their recordings, the flow questions with their answers, and the metadata. A change to the flow generator is a commit of its own.

Report in at most 15 lines: the rule, the count of red cases or open questions, what the org would not let you record, and each answer that surprised you.
