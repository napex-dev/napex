class Box {
    Integer w;
    Integer h;
    Box() {
        this(1);
        System.debug('Box()');
    }
    Box(Integer side) {
        this(side, side);
        System.debug('Box(side)');
    }
    Box(Integer w, Integer h) {
        this.w = w;
        this.h = h;
        System.debug('Box(w, h)');
    }
}
Box a = new Box();
System.debug(a.w * a.h);
Box b = new Box(3);
System.debug(b.w * b.h);
Box c = new Box(2, 5);
System.debug(c.w * c.h);
