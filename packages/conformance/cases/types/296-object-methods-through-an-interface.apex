interface Described {
    String toString();
    Boolean equals(Object other);
    Integer hashCode();
}
class Plain implements Described {
    Integer size = 1;
}
Described first = new Plain();
Described second = new Plain();
System.debug(first.toString());
System.debug(first.equals(second));
System.debug(first.equals(first));
System.debug(first.hashCode() == second.hashCode());
