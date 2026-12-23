// coverage
// Which lines of a condition or a ternary are covered when an operand does or does not run.
@IsTest
private class Tst_CovLogic {
    @IsTest static void logic() {
        Sb_CovLogic.orAllFalse(false);
        Sb_CovLogic.orSecondTrue(false, true);
        Sb_CovLogic.andAllTrue(true);
        Sb_CovLogic.andLastFalse(true, false);
        Sb_CovLogic.orOfCalls(1);
        Sb_CovLogic.andOfCalls(1);
        Sb_CovLogic.comparisons(2);
        Sb_CovLogic.returned(true);
        Sb_CovLogic.ternaryFalse(1);
    }
}
