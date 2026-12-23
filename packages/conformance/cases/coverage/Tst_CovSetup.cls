// coverage
// Is code only @TestSetup runs covered?
@IsTest
private class Tst_CovSetup {
    @TestSetup static void data() {
        Sb_CovSetupOnly.prepare();
    }

    @IsTest static void nothing() {
        System.assert(true);
    }
}
