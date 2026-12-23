interface Sb_OneAccIface {
    String v(Account row);
}
class Sb_OneAccImpl implements Sb_OneAccIface {
    public String v(SObject row) { return 'x'; }
}
System.debug(new Sb_OneAccImpl().v(new Account()));
