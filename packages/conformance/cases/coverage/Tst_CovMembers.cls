// coverage
// The lines the org counts for members: fields, initializer blocks, constructors, properties, inner types; test classes not at all.
@IsTest
private class Tst_CovMembers {
    private class Helper {
        Integer twice(Integer n) {
            return n * 2;
        }
    }

    @IsTest static void members() {
        Sb_CovMembers m = new Sb_CovMembers();
        Sb_CovMembers s = new Sb_CovMembers('x');
        Sb_CovMembers b = new Sb_CovMembers(true);
        m.auto = 1;
        System.assertEquals(1, m.auto);
        m.autoSpread = m.written;
        m.written = 2;
        System.assertEquals(1, m.half);
        m.half = 3;
        System.assertEquals(1, m.oneLine);
        System.assertEquals(1, m.lazy);
        m.overridden();
        m.visible();
        m.calledEmpty();
        Sb_CovMembers.hiddenStatic = new Helper().twice(2);
        Sb_CovMembers.Named square = new Sb_CovMembers.Square();
        square.name();
        System.assertEquals(2, Sb_CovConsts.TWO.length() - Sb_CovConsts.ONE);
        System.assertEquals(1, Sb_CovFields.read());
    }
}
