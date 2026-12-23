class Node {
    String name;
    Node other;
    List<Node> kids = new List<Node>();
}
Node a = new Node();
a.name = 'a';
Node b = new Node();
b.name = 'b';
a.other = b;
b.other = a;
try {
    System.debug('a: ' + a);
} catch (Exception e) {
    System.debug('a threw ' + e.getTypeName() + ': ' + e.getMessage());
}
Node s = new Node();
s.name = 's';
s.other = s;
try {
    System.debug('s: ' + String.valueOf(s));
} catch (Exception e) {
    System.debug('s threw ' + e.getTypeName() + ': ' + e.getMessage());
}
Node c = new Node();
c.kids.add(c);
try {
    System.debug('c: ' + String.valueOf(c));
} catch (Exception e) {
    System.debug('c threw ' + e.getTypeName() + ': ' + e.getMessage());
}
