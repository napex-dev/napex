// Every assert that takes a message, given null as one: written as a literal and held in a variable, for an assertion that holds and one that does not, and for a comparison of types that cannot be compared.
@IsTest
private class Tst_AssertNullMessages {
    @IsTest static void assertTrueHoldsLiteral() { System.assert(true, null); }
    @IsTest static void assertTrueHoldsVariable() { Object m = null; System.assert(true, m); }
    @IsTest static void assertTrueFailsLiteral() { System.assert(false, null); }
    @IsTest static void assertTrueFailsVariable() { Object m = null; System.assert(false, m); }
    @IsTest static void assertEqualsHoldsLiteral() { System.assertEquals(1, 1, null); }
    @IsTest static void assertEqualsHoldsVariable() { Object m = null; System.assertEquals(1, 1, m); }
    @IsTest static void assertEqualsFailsLiteral() { System.assertEquals(1, 2, null); }
    @IsTest static void assertEqualsFailsVariable() { Object m = null; System.assertEquals(1, 2, m); }
    @IsTest static void assertNotEqualsHoldsLiteral() { System.assertNotEquals(1, 2, null); }
    @IsTest static void assertNotEqualsHoldsVariable() { Object m = null; System.assertNotEquals(1, 2, m); }
    @IsTest static void assertNotEqualsFailsLiteral() { System.assertNotEquals(1, 1, null); }
    @IsTest static void assertNotEqualsFailsVariable() { Object m = null; System.assertNotEquals(1, 1, m); }
    @IsTest static void areEqualHoldsLiteral() { Assert.areEqual(1, 1, null); }
    @IsTest static void areEqualHoldsVariable() { String m = null; Assert.areEqual(1, 1, m); }
    @IsTest static void areEqualFailsLiteral() { Assert.areEqual(1, 2, null); }
    @IsTest static void areEqualFailsVariable() { String m = null; Assert.areEqual(1, 2, m); }
    @IsTest static void areNotEqualHoldsLiteral() { Assert.areNotEqual(1, 2, null); }
    @IsTest static void areNotEqualHoldsVariable() { String m = null; Assert.areNotEqual(1, 2, m); }
    @IsTest static void areNotEqualFailsLiteral() { Assert.areNotEqual(1, 1, null); }
    @IsTest static void areNotEqualFailsVariable() { String m = null; Assert.areNotEqual(1, 1, m); }
    @IsTest static void isTrueHoldsLiteral() { Assert.isTrue(true, null); }
    @IsTest static void isTrueHoldsVariable() { String m = null; Assert.isTrue(true, m); }
    @IsTest static void isTrueFailsLiteral() { Assert.isTrue(false, null); }
    @IsTest static void isTrueFailsVariable() { String m = null; Assert.isTrue(false, m); }
    @IsTest static void isFalseHoldsLiteral() { Assert.isFalse(false, null); }
    @IsTest static void isFalseHoldsVariable() { String m = null; Assert.isFalse(false, m); }
    @IsTest static void isFalseFailsLiteral() { Assert.isFalse(true, null); }
    @IsTest static void isFalseFailsVariable() { String m = null; Assert.isFalse(true, m); }
    @IsTest static void isNullHoldsLiteral() { Assert.isNull(null, null); }
    @IsTest static void isNullHoldsVariable() { String m = null; Assert.isNull(null, m); }
    @IsTest static void isNullFailsLiteral() { Assert.isNull(1, null); }
    @IsTest static void isNullFailsVariable() { String m = null; Assert.isNull(1, m); }
    @IsTest static void isNotNullHoldsLiteral() { Assert.isNotNull(1, null); }
    @IsTest static void isNotNullHoldsVariable() { String m = null; Assert.isNotNull(1, m); }
    @IsTest static void isNotNullFailsLiteral() { Assert.isNotNull(null, null); }
    @IsTest static void isNotNullFailsVariable() { String m = null; Assert.isNotNull(null, m); }
    @IsTest static void failFailsLiteral() { Assert.fail(null); }
    @IsTest static void failFailsVariable() { String m = null; Assert.fail(m); }
    @IsTest static void isInstanceOfTypeHoldsLiteral() { Assert.isInstanceOfType(1, Integer.class, null); }
    @IsTest static void isInstanceOfTypeHoldsVariable() { String m = null; Assert.isInstanceOfType(1, Integer.class, m); }
    @IsTest static void isInstanceOfTypeFailsLiteral() { Assert.isInstanceOfType(1, String.class, null); }
    @IsTest static void isInstanceOfTypeFailsVariable() { String m = null; Assert.isInstanceOfType(1, String.class, m); }
    @IsTest static void isNotInstanceOfTypeHoldsLiteral() { Assert.isNotInstanceOfType(1, String.class, null); }
    @IsTest static void isNotInstanceOfTypeHoldsVariable() { String m = null; Assert.isNotInstanceOfType(1, String.class, m); }
    @IsTest static void isNotInstanceOfTypeFailsLiteral() { Assert.isNotInstanceOfType(1, Integer.class, null); }
    @IsTest static void isNotInstanceOfTypeFailsVariable() { String m = null; Assert.isNotInstanceOfType(1, Integer.class, m); }
    @IsTest static void assertEqualsIncompatible() { Object a = (Id) '001000000000001AAA'; Object b = 1; System.assertEquals(a, b, null); }
    @IsTest static void assertNotEqualsIncompatible() { Object a = (Id) '001000000000001AAA'; Object b = 1; System.assertNotEquals(a, b, null); }
    @IsTest static void areEqualIncompatible() { Object a = (Id) '001000000000001AAA'; Object b = 1; Assert.areEqual(a, b, null); }
    @IsTest static void areNotEqualIncompatible() { Object a = (Id) '001000000000001AAA'; Object b = 1; Assert.areNotEqual(a, b, null); }
}
