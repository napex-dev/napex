// coverage
// The lines the org counts for statements: declarations, several on a line, one over several lines, System.debug, braces.
@IsTest
private class Tst_CovLines {
    @IsTest static void statements() {
        Sb_CovLines.declarations();
        Sb_CovLines.sameLine();
        Sb_CovLines.debugOnly();
        Sb_CovLines.punctuation();
        Sb_CovLines.spread();
        Sb_CovLines.constants();
        Sb_CovLines.returns(0);
        Sb_CovLines.returns(2);
        Sb_CovLines.bare(true);
        Sb_CovLines.bare(false);
        Sb_CovLines.multiLineSignature(1, 2);
        Sb_CovLines.oneLiner();
        Sb_CovLines.emptyOneLiner();
        Sb_CovLines.empty();
        Sb_CovLines.onlyDebug();
        Sb_CovLines.braceAndCode();
    }
}
