// What Id.valueOf and assignment make of an 18-character text with a suffix that is no checksum, by the API version of the class that runs it.
@IsTest
private class Tst_NpspIdsByVersion {
    @IsTest static void api53() { System.assert(false, 'R: ' + Sb_NpspIds53.observe()); }
    @IsTest static void api67() { System.assert(false, 'R: ' + Sb_NpspIds67.observe()); }
}
