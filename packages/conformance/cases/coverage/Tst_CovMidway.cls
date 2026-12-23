// coverage
// Which lines of a statement over several lines are covered when it throws midway.
@IsTest
private class Tst_CovMidway {
    @IsTest static void midway() {
        try { Sb_CovMidway.sum(0); } catch (Exception e) {}
        try { Sb_CovMidway.literal(0); } catch (Exception e) {}
        try { Sb_CovMidway.arguments(0); } catch (Exception e) {}
        try { Sb_CovMidway.chain(0); } catch (Exception e) {}
        try { Sb_CovMidway.condition(0); } catch (Exception e) {}
        try { Sb_CovMidway.calledArgument(); } catch (Exception e) {}
    }
}
