class Shape {
    public String label = 'shape';
    public Integer sides;
}
class Square extends Shape {
    public Integer size = 3;
    public Square() {
        sides = 4;
    }
}
Square s = new Square();
System.debug(s.label + ' ' + s.sides + ' ' + s.size);
System.debug(s);
Shape sh = s;
System.debug(sh);
