interface Sb_OneSoIface {
    String v(SObject row);
}
class Sb_OneSoImpl implements Sb_OneSoIface {
    public String v(Account row) { return 'x'; }
}
System.debug(new Sb_OneSoImpl().v(new Account()));
