class Cell {
    Integer v;
}
Cell a = new Cell();
a.v = 1;
Cell b = a;
b.v = 2;
System.debug(a.v);
Cell c = new Cell();
c.v = 2;
System.debug(a == b);
System.debug(a == c);
System.debug(a != c);
System.debug(a === b);
System.debug(a === c);
System.debug(a == null);
