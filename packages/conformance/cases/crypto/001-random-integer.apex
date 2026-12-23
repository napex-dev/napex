Object i = Crypto.getRandomInteger();
System.debug(i instanceof Integer);
Integer n = Crypto.getRandomInteger();
System.debug(n >= -2147483647 - 1 && n <= 2147483647);
Boolean differs = false;
for (Integer k = 0; k < 20; k++) {
    if (Crypto.getRandomInteger() != n) {
        differs = true;
    }
}
System.debug(differs);
System.debug(Math.mod(Math.abs(Crypto.getRandomInteger()), 62) < 62);
