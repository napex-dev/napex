Object l = Crypto.getRandomLong();
System.debug(l instanceof Long);
Long n = Crypto.getRandomLong();
System.debug(n >= -9223372036854775807L - 1L && n <= 9223372036854775807L);
Boolean differs = false;
for (Integer k = 0; k < 20; k++) {
    if (Crypto.getRandomLong() != n) {
        differs = true;
    }
}
System.debug(differs);
