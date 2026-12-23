class Key {
    String k;
    Key(String k) {
        this.k = k;
    }
    public Boolean equals(Object other) {
        System.debug('equals called');
        if (other instanceof Key) {
            return ((Key) other).k == k;
        }
        return false;
    }
    public Integer hashCode() {
        return 1;
    }
}
Key a = new Key('A');
Key b = new Key('a');
Key c = new Key('B');
System.debug(a == b);
System.debug(a == c);
System.debug(a === b);
System.debug(a.equals(b));
