Integer sum = 0;
for (Integer i = 0; i < 10; i++) {
    if (i == 7) break;
    if (i == 2) continue;
    sum += i;
}
System.debug(sum);
