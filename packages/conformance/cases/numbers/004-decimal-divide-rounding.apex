Decimal ten = 10;
for (RoundingMode m : RoundingMode.values()) {
  if (m == RoundingMode.UNNECESSARY) continue;
  System.debug(m + ' ' + ten.divide(3, 2, m) + ' ' + (-ten).divide(3, 2, m) + ' ' + Decimal.valueOf(25).divide(10, 0, m) + ' ' + Decimal.valueOf(-25).divide(10, 0, m) + ' ' + Decimal.valueOf(15).divide(10, 0, m));
}
System.debug(ten.divide(4, 2, RoundingMode.UNNECESSARY));
System.debug(ten.divide(3, 0, RoundingMode.HALF_UP) + ' ' + ten.divide(3, 5, RoundingMode.HALF_UP) + ' ' + ten.divide(3, 10, RoundingMode.DOWN));
System.debug(ten.divide(Decimal.valueOf('0.3'), 4, RoundingMode.HALF_UP));
System.debug(Decimal.valueOf('1.50').divide(2, 1, RoundingMode.HALF_UP));
System.debug(Decimal.valueOf('0.0000001').divide(3, 12, RoundingMode.HALF_UP));
System.debug(Decimal.valueOf('99999999999999999999.99').divide(7, 3, RoundingMode.HALF_EVEN));
System.debug(Decimal.valueOf(0).divide(5, 2, RoundingMode.HALF_UP));
System.debug(ten.divide(3, -1, RoundingMode.HALF_UP));
