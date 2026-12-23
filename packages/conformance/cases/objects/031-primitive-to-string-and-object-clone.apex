public class Box {
  public Integer n = 1;
  public List<Integer> items = new List<Integer>{ 1 };
}
Integer i = 5;
System.debug(i.toString() + ' ' + (3000000000L).toString() + ' ' + (1.50).toString() + ' ' + 'x'.toString());
Box a = new Box();
Box b = a.clone();
b.n = 2;
b.items.add(2);
System.debug(a.n + ' ' + b.n + ' ' + a.items + ' ' + (a === b) + ' ' + (a.items === b.items));
