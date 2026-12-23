// coverage
// The line an increment by 1 leaves uncovered, over lines, after different statements.
@IsTest
private class Tst_CovFolds {
    @IsTest static void folds() {
        Sb_CovFolds.afterDeclaration();
        Sb_CovFolds.addAfterDeclaration();
        Sb_CovFolds.afterCall();
        Sb_CovFolds.afterAdd();
        Sb_CovFolds.afterOtherDeclaration();
        Sb_CovFolds.parameter(1);
        Sb_CovFolds.first(1);
        Sb_CovFolds.usedLater();
    }
}
