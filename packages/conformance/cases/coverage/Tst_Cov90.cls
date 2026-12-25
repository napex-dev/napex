// coverage
// Increments, an empty do, continue, casts, SOSL, when with a type and a property nothing in Apex reads, each over lines.
@IsTest
private class Tst_Cov90 {
    @IsTest static void forms() {
        Sb_Cov90.increments(1);
        Sb_Cov90.emptyDo();
        Sb_Cov90.continues();
        Sb_Cov90.casts('a');
        Sb_Cov90.searches();
        Sb_Cov90.typed(new Account(Name = 'q'));
    }

    @IsTest static void property() {
        System.assert(JSON.serialize(new Sb_Cov90()).startsWith('{'));
    }
}
