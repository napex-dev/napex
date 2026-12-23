// Decimal.pow(Integer): the result's scale and the exponent's range.
Decimal two = 2;
Decimal one_five = 1.5;
Decimal ten = 10;
Decimal one_fifty = 1.50;
Decimal zero = 0;
Decimal minus_two = -2;
System.debug(two.pow(10));
System.debug(two.pow(0));
System.debug(one_five.pow(3));
System.debug(ten.pow(3).scale());
System.debug(one_fifty.pow(2));
System.debug(zero.pow(0));
System.debug(minus_two.pow(3));
System.debug(two.pow(100));
for (Integer n : new List<Integer>{ -1, 32768 }) {
    try {
        System.debug(two.pow(n));
    } catch (Exception e) {
        System.debug(n + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
try {
    Integer none = null;
    System.debug(two.pow(none));
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
Decimal nothing = null;
try {
    System.debug(nothing.pow(2));
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
