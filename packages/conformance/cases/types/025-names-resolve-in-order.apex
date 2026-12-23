class Counter {
    Integer count = 0;
    Integer bump(Integer count) {
        this.count += count;
        return this.count;
    }
}
Counter c = new Counter();
System.debug(c.bump(2));
System.debug(c.bump(3));
Integer c2 = 7;
for (Integer i = 0; i < 2; i++) {
    Integer sum = i + c2;
    System.debug(sum);
}
try {
    throw new DmlException('boom');
} catch (DmlException e) {
    System.debug(e.getMessage());
}
