// Math.ceil and Math.floor of a Decimal expression are Decimals, so an Integer cast of them compiles.
Integer rows = 7;
Integer maxRows = 2;
Integer parts = (Integer) Math.ceil(rows / (Decimal) maxRows);
Integer down = (Integer) Math.floor(rows / (Decimal) maxRows);
System.debug(parts);
System.debug(down);
