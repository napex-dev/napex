// The message of every System.assert* and Assert.* variant when it fails, with and without a custom message and with the types the values come in.
// An AssertException cannot be caught, so each variant is a test method of its own and the recording carries the method's failure.
@IsTest
private class Tst_AssertMessages {
    static Account acc() { return new Account(Name = 'A'); }

    @IsTest static void assertFalse() { System.assert(false); }
    @IsTest static void assertFalseMsg() { System.assert(false, 'custom'); }
    @IsTest static void assertFalseNumberMsg() { System.assert(false, 12); }
    @IsTest static void assertFalseNullMsg() { System.assert(false, null); }
    @IsTest static void assertEqualsInt() { System.assertEquals(1, 2); }
    @IsTest static void assertEqualsIntMsg() { System.assertEquals(1, 2, 'custom'); }
    @IsTest static void assertEqualsString() { System.assertEquals('a', 'b'); }
    @IsTest static void assertEqualsCase() { System.assertEquals('a', 'A'); }
    @IsTest static void assertEqualsNullExpected() { System.assertEquals(null, 1); }
    @IsTest static void assertEqualsNullActualMsg() { System.assertEquals(1, null, 'custom'); }
    @IsTest static void assertEqualsList() { System.assertEquals(new List<Integer>{ 1, 2 }, new List<Integer>{ 1, 3 }); }
    @IsTest static void assertEqualsSet() { System.assertEquals(new Set<String>{ 'a' }, new Set<String>{ 'b' }); }
    @IsTest static void assertEqualsMap() { System.assertEquals(new Map<String, Integer>{ 'a' => 1 }, new Map<String, Integer>{ 'a' => 2 }); }
    @IsTest static void assertEqualsSObject() { System.assertEquals(acc(), new Account(Name = 'B')); }
    @IsTest static void assertEqualsDecimal() { System.assertEquals(1.5, 2.5); }
    @IsTest static void assertEqualsBoolean() { System.assertEquals(true, false); }
    @IsTest static void assertEqualsDate() { System.assertEquals(Date.newInstance(2020, 1, 2), Date.newInstance(2020, 1, 3)); }
    @IsTest static void assertNotEqualsInt() { System.assertNotEquals(1, 1); }
    @IsTest static void assertNotEqualsIntMsg() { System.assertNotEquals(1, 1, 'custom'); }
    @IsTest static void assertNotEqualsString() { System.assertNotEquals('a', 'a'); }
    @IsTest static void assertNotEqualsNull() { System.assertNotEquals(null, null); }
    @IsTest static void assertNotEqualsList() { System.assertNotEquals(new List<Integer>{ 1 }, new List<Integer>{ 1 }); }
    @IsTest static void assertNotEqualsSObject() { Account a = acc(); System.assertNotEquals(a, a); }
    @IsTest static void areEqualInt() { Assert.areEqual(1, 2); }
    @IsTest static void areEqualIntMsg() { Assert.areEqual(1, 2, 'custom'); }
    @IsTest static void areEqualStringMsg() { Assert.areEqual('a', 'b', 'custom'); }
    @IsTest static void areEqualList() { Assert.areEqual(new List<Integer>{ 1 }, new List<Integer>{ 2 }); }
    @IsTest static void areEqualSObjectMsg() { Assert.areEqual(acc(), new Account(Name = 'B'), 'custom'); }
    @IsTest static void areNotEqualInt() { Assert.areNotEqual(1, 1); }
    @IsTest static void areNotEqualStringMsg() { Assert.areNotEqual('a', 'a', 'custom'); }
    @IsTest static void areNotEqualNull() { Assert.areNotEqual(null, null); }
    @IsTest static void areNotEqualListMsg() { Assert.areNotEqual(new List<Integer>{ 1 }, new List<Integer>{ 1 }, 'custom'); }
    @IsTest static void isTrue() { Assert.isTrue(false); }
    @IsTest static void isTrueMsg() { Assert.isTrue(false, 'custom'); }
    @IsTest static void isFalse() { Assert.isFalse(true); }
    @IsTest static void isFalseMsg() { Assert.isFalse(true, 'custom'); }
    @IsTest static void isNull() { Assert.isNull(1); }
    @IsTest static void isNullMsg() { Assert.isNull('x', 'custom'); }
    @IsTest static void isNullSObject() { Assert.isNull(acc()); }
    @IsTest static void isNotNull() { Assert.isNotNull(null); }
    @IsTest static void isNotNullMsg() { Assert.isNotNull(null, 'custom'); }
    @IsTest static void fail() { Assert.fail(); }
    @IsTest static void failMsg() { Assert.fail('custom'); }
    @IsTest static void isInstanceOfType() { Assert.isInstanceOfType(1, String.class); }
    @IsTest static void isInstanceOfTypeMsg() { Assert.isInstanceOfType('x', Integer.class, 'custom'); }
    @IsTest static void isInstanceOfTypeNull() { Assert.isInstanceOfType(null, String.class); }
    @IsTest static void isInstanceOfTypeSObject() { Assert.isInstanceOfType(acc(), Contact.class); }
    @IsTest static void isNotInstanceOfType() { Assert.isNotInstanceOfType(1, Integer.class); }
    @IsTest static void isNotInstanceOfTypeMsg() { Assert.isNotInstanceOfType(acc(), Account.class, 'custom'); }
}
