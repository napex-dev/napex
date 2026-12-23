class Point {
    Integer x;
    Integer y;
    Point(Integer x, Integer y) {
        this.x = x;
        this.y = y;
    }
    Integer sum() {
        return x + this.y;
    }
    Integer doubled() {
        return sum() * 2;
    }
}
Point p = new Point(2, 5);
System.debug(p.sum());
System.debug(p.doubled());
System.debug(new Point(1, 1).doubled());
