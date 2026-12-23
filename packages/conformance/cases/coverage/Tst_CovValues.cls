// coverage
// Which constant fields and constant expressions have lines, and which parts of a property are covered.
@IsTest
private class Tst_CovValues {
    @IsTest static void values() {
        Sb_CovValues.concat('a');
        Sb_CovValues.queries('a');
        Sb_CovValues.odds(new List<Integer>{ 1 }, new Account());
        Sb_CovValues.properties();
    }
}
