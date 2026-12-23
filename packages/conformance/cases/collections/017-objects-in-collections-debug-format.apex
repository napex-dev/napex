class Point {
    Integer x;
    Integer y;
    Point(Integer x, Integer y) {
        this.x = x;
        this.y = y;
    }
}
class Named {
    String n;
    Named(String n) {
        this.n = n;
    }
    public override String toString() {
        return 'Named(' + n + ')';
    }
}
List<Point> ps = new List<Point>{new Point(1, 2), null};
System.debug(ps);
System.debug(new List<Named>{new Named('a')});
System.debug(new Map<String, Point>{'p' => new Point(3, 4)});
System.debug(new Set<Named>{new Named('b')});
System.debug('' + new List<Named>{new Named('c')});
