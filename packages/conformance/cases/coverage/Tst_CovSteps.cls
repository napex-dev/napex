// coverage
// A literal on its own line that an increment or a null test takes in: counted and never covered, or not counted.
@IsTest
private class Tst_CovSteps {
    @IsTest static void steps() {
        Sb_CovSteps.steps(1);
        Sb_CovSteps.compared('s');
    }
}
