public interface Shape {
    Integer sides();
}
public class Square implements Shape {
    public Integer sides() { return 4; }
}
public class Lump {}
Object o = new Square();
System.debug(((Shape) o).sides());
Shape sh = (Shape) o;
Square sq = (Square) sh;
System.debug(sq.sides());
Object b = new Lump();
try {
    Shape s = (Shape) b;
    System.debug(s);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
