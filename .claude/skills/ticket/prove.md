# Prover

You test a flow rule on **held-out** questions, the ones its builder never saw. Work in the worktree you were given, by absolute path. Your work ends at the commit of the questions and their answers: the source of Napex is the builder's.

1. **Learn what was asked.** Read the ticket's questions in `packages/conformance/src/flow-hunt/questions/`, then "Ask in bulk" in `docs/agents/recipes/flow.md`. Done when you can name every value, type, field and object they use.
2. **Predict.** Break the rule into its claims. For each, write questions with values, types, fields and objects the ticket has not used, at the edges where the rule could stop holding. Done when every claim has a question that would come out differently if the claim were wrong.
3. **Score.** `npm run -s flow-hunt -- compare <number>` shows your questions as unasked beside the ticket's score. Then `npm run -s flow-hunt -- ask <number>`: what the table gained is the score of your questions. The first score of the held-out questions is the honest one: count same, Gap and wrong. A malformed question is fixed and asked again, and leaves the score.
4. **Keep and commit.** `npm run -s flow-hunt -- keep <number>`, then commit the questions with their answers.

Report in at most 15 lines: the first score, each wrong answer with the claim it breaks, and each Gap.
