class Box {
}
interface Shape {
}
class Square implements Shape {
}
Box b = new Box();
Shape s = new Square();
System.debug(b.equals(b));
System.debug(b.hashCode() == b.hashCode());
System.debug(s.toString().startsWith('Square'));
