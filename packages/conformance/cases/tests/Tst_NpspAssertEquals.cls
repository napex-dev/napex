// System.assertEquals between a Decimal and a Double of the same calculation in either order, and between a 15-character Id and its 18-character form by their types.
@IsTest
private class Tst_NpspAssertEquals {
    static Decimal pct() { return 50.0025 / 100.01 * 100; }
    static Double dbl() { return (50.0025 / 100.01) * 100; }

    @IsTest static void doubleExpected() { System.assertEquals(dbl(), pct()); }
    @IsTest static void decimalExpected() { System.assertEquals(pct(), dbl()); }
    @IsTest static void notEquals() { System.assertNotEquals(dbl(), pct()); }
    @IsTest static void notEqualsDecimalExpected() { System.assertNotEquals(pct(), dbl()); }
    @IsTest static void areEqual() { Assert.areEqual(dbl(), pct()); }
    @IsTest static void areEqualDecimalExpected() { Assert.areEqual(pct(), dbl()); }
    @IsTest static void thirds() { Decimal d = 1.0 / 3; Double x = 1.0 / 3; System.assertEquals(x, d); }
    @IsTest static void nearDecimals() { System.assertEquals(Decimal.valueOf('0.1'), Decimal.valueOf('0.10000000000000000001')); }
    @IsTest static void doubleNear() { System.assertEquals(Double.valueOf('0.1'), Decimal.valueOf('0.10000000000000000001')); }
    @IsTest static void integerNear() { Double x = 3; System.assertEquals(3, Decimal.valueOf('3.0000000000000000000001') + 0, 'd'); }
    @IsTest static void inList() { System.assertEquals(new List<Double>{ dbl() }, new List<Decimal>{ pct() }); }
    @IsTest static void inObjectList() { System.assertEquals(new List<Object>{ dbl() }, new List<Object>{ pct() }); }
    @IsTest static void inMap() { System.assertEquals(new Map<String, Object>{ 'a' => dbl() }, new Map<String, Object>{ 'a' => pct() }); }

    static String s15 = '001000000000001';
    static String s18 = '001000000000001AAA';

    @IsTest static void idAndString() { Id i = s15; System.assertEquals(i, s18); }
    @IsTest static void stringAndId() { Id i = s18; System.assertEquals(s15, i); }
    @IsTest static void twoStrings() { System.assertEquals(s15, s18); }
    @IsTest static void objectHoldingText() { Object o = s15; System.assertEquals(o, s18); }
    @IsTest static void textAndObjectHoldingId() { Object o = (Id) s15; System.assertEquals(s18, o); }
    @IsTest static void objectIdAndObjectText() { Object a = (Id) s15; Object b = s18; System.assertEquals(a, b); }
    @IsTest static void idAndStringNotEquals() { Id i = s15; System.assertNotEquals(i, s18); }
    @IsTest static void areEqualIdString() { Id i = s15; Assert.areEqual(i, s18); }
    @IsTest static void listsOfIds() { System.assertEquals(new List<Id>{ s15 }, new List<String>{ s18 }); }
}
