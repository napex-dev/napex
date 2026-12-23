// coverage
// The lines the org counts for branches: if and else with and without braces, conditions and ternaries over lines, switch.
@IsTest
private class Tst_CovBranches {
    @IsTest static void branches() {
        Sb_CovBranch.braced(1);
        Sb_CovBranch.bare(1);
        Sb_CovBranch.conditions(0);
        Sb_CovBranch.ternaries(1);
        Sb_CovBranch.onNumber(3);
        Sb_CovBranch.onColor(Sb_CovColor.GREEN);
        Sb_CovBranch.onRecord(new Contact(LastName = 'x'));
        Sb_CovBranch.onCall('b');
    }
}
