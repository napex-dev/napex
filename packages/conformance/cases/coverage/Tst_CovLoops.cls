// coverage
// The lines the org counts for loops: for, for each, while, do, with break and continue.
@IsTest
private class Tst_CovLoops {
    @IsTest static void loops() {
        insert new Account(Name = 'Sb_Cov loop');
        Sb_CovLoops.counted(2);
        Sb_CovLoops.each(new List<Integer>{ 1, 2 });
        Sb_CovLoops.whiles(1);
        Sb_CovLoops.jumps();
        Sb_CovLoops.dead();
    }
}
