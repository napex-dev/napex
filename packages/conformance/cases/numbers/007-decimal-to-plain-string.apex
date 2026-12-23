System.debug(Decimal.valueOf('1.50').toPlainString());
System.debug(Decimal.valueOf(100).toPlainString());
System.debug(Decimal.valueOf('-0.5').toPlainString());
System.debug(Decimal.valueOf(0).toPlainString());
System.debug(Decimal.valueOf('0.000').toPlainString());
System.debug(Decimal.valueOf('12345678901234567890.123456789').toPlainString());
System.debug(Decimal.valueOf('0.0000000001').toPlainString());
System.debug(Decimal.valueOf(Math.pow(10, 20)).toPlainString());
System.debug(Decimal.valueOf(Math.pow(10, -9)).toPlainString());
System.debug((Decimal) Math.pow(10, 10));
System.debug(((Decimal) Math.pow(10, 10)).toPlainString());
System.debug(Decimal.valueOf('1.50').toString());
System.debug(Decimal.valueOf('1.50').stripTrailingZeros().toPlainString());
System.debug(Decimal.valueOf('100').stripTrailingZeros());
System.debug(Decimal.valueOf('100').stripTrailingZeros().toPlainString());
try { Decimal n = null; System.debug(n.toPlainString()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
