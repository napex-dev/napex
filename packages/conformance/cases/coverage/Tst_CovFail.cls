// coverage
// What a test that fails halfway had run stays covered, when an assert fails and when an exception is not caught.
@IsTest
private class Tst_CovFail {
    @IsTest static void assertFails() {
        System.assertEquals(0, Sb_CovHalf.first());
        Sb_CovHalf.second();
    }

    @IsTest static void crashes() {
        Sb_CovHalf.crash(0);
    }
}
