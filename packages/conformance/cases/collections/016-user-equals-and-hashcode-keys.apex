class Key {
    String k;
    Key(String k) {
        this.k = k;
    }
    public override String toString() {
        return k.toLowerCase();
    }
    public Boolean equals(Object other) {
        System.debug('equals ' + k + ' ' + other);
        return ('' + other) == ('' + this);
    }
    public Integer hashCode() {
        System.debug('hashCode ' + k);
        return 7;
    }
}
Set<Key> s = new Set<Key>();
s.add(new Key('A'));
System.debug(s.add(new Key('a')));
System.debug(s.size());
System.debug(s.contains(new Key('A')));
Map<Key, Integer> m = new Map<Key, Integer>();
m.put(new Key('x'), 1);
m.put(new Key('X'), 2);
System.debug(m.size());
System.debug(m.get(new Key('x')));
