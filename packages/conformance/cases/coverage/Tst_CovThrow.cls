// coverage
// The lines the org counts around try, catch, finally, throw and a statement that throws, and for DML and runAs.
@IsTest
private class Tst_CovThrow {
    @IsTest static void exceptions() {
        Sb_CovThrow.quiet();
        Sb_CovThrow.caught();
        Sb_CovThrow.statementThrows();
        Sb_CovThrow.calls();
        try {
            Sb_CovThrow.throwsOut();
        } catch (Exception e) {
        }
        Sb_CovThrow.dml();
    }
}
