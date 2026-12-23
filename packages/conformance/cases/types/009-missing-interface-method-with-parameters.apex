interface Shape {
    String name(Integer i, List<String> xs);
}
class Square implements Shape {
}
System.debug(new Square());
