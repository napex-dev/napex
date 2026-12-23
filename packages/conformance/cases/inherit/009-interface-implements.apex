interface Shape {
    Decimal area();
}
interface Named {
    String name();
}
class Rect implements Shape, Named {
    Decimal w;
    Decimal h;
    Rect(Decimal w, Decimal h) {
        this.w = w;
        this.h = h;
    }
    public Decimal area() {
        return w * h;
    }
    public String name() {
        return 'rect';
    }
}
Shape s = new Rect(2, 3.5);
System.debug(s.area());
Named n = new Rect(1, 1);
System.debug(n.name());
System.debug(s);
