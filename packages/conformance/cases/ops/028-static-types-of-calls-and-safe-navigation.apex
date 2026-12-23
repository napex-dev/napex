class Holder {
    Double d;
}
Long big() {
    return 3000000000L;
}
System.debug((Integer) big());
Holder h = null;
System.debug(h?.d ?? 1);
List<Long> xs = new List<Long>{ 5000000000L };
System.debug((Integer) xs[0]);
System.debug((Integer) (xs[0] + 1));
