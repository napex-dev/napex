class Box {
}
Box a = new Box();
Box b = a;
System.debug(a === b);
System.debug(a !== new Box());
