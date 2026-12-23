// coverage
// The lines of loop, if, catch, switch and method heads that are split over lines.
@IsTest
private class Tst_CovHeads {
    @IsTest static void heads() {
        Sb_CovHeads.loops(new List<Integer>(), new List<Integer>{ 1 });
        Sb_CovHeads.ifs(true, false);
        Sb_CovHeads.catches(0);
        Sb_CovHeads.first(1);
        Sb_CovHeads.modifiers();
    }
}
