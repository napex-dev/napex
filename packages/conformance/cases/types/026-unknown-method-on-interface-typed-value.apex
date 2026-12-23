interface Shape {
    Integer sides();
}
class Square implements Shape {
    public Integer sides() {
        return 4;
    }
    public String name() {
        return 'square';
    }
}
Shape s = new Square();
System.debug(s.sides());
System.debug(s.name());
