// coverage
// Which line a keyword, an operand or a member name alone on a line counts for.
@IsTest
private class Tst_CovWords {
    @IsTest static void words() {
        Sb_CovWords.loops(1);
        Sb_CovWords.branches(true, false);
        Sb_CovWords.operands(1, 2, 's');
        Sb_CovWords.names(new List<Integer>{ 1 });
        Sb_CovWords.build();
    }
}
