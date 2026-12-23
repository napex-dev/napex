class Pair {
    Integer a;
    String b;
    Decimal c;
    Pair child;
}
Pair p = new Pair();
System.debug(p);
p.a = 1;
p.b = 'x';
p.c = 1.50;
p.child = new Pair();
System.debug(p);
System.debug('p=' + p);
