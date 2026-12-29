// A field initializer that calls a method on a field declared below it: what the class holds when it is first used.
@IsTest
private class Tst_ForwardReferenceThroughAMethod {
    @IsTest
    static void readsfinalOld() {
        System.assertEquals('', String.valueOf(Sb_ForwardFinalOld.base));
    }

    @IsTest
    static void readsfinal() {
        System.assertEquals('', String.valueOf(Sb_ForwardFinal.base));
    }

    @IsTest
    static void readsplainOld() {
        System.assertEquals('', String.valueOf(Sb_ForwardPlainOld.base));
    }

    @IsTest
    static void readsplain() {
        System.assertEquals('', String.valueOf(Sb_ForwardPlain.base));
    }

    @IsTest
    static void readsconcatOld() {
        System.assertEquals('', String.valueOf(Sb_ForwardConcatOld.base));
    }

    @IsTest
    static void readsconcat() {
        System.assertEquals('', String.valueOf(Sb_ForwardConcat.base));
    }

    @IsTest
    static void readscallOld() {
        System.assertEquals('', String.valueOf(Sb_ForwardCallOld.base));
    }

    @IsTest
    static void readscall() {
        System.assertEquals('', String.valueOf(Sb_ForwardCall.base));
    }

    @IsTest
    static void readsnumberOld() {
        System.assertEquals('', String.valueOf(Sb_ForwardNumberOld.base));
    }

    @IsTest
    static void readsnumber() {
        System.assertEquals('', String.valueOf(Sb_ForwardNumber.base));
    }

    @IsTest
    static void readsLong() {
        System.assertEquals('', String.valueOf(Sb_ForwardLong.base));
    }

    @IsTest
    static void readsDecimal() {
        System.assertEquals('', String.valueOf(Sb_ForwardDecimal.base));
    }

    class Instances {
        final Integer base = hex.length();
        final String hex = '0123456789abcdef';
    }

    @IsTest
    static void instanceFields() {
        System.assertEquals('', String.valueOf(new Instances().base));
    }
}
