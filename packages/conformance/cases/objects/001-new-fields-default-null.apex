class Point {
    Integer x;
    Integer y;
    String label;
}
Point p = new Point();
System.debug(p.x);
p.x = 3;
p.y = p.x + 4;
System.debug(p.x + ',' + p.y);
System.debug(p.label);
