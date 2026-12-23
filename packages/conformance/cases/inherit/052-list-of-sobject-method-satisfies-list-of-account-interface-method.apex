interface Sb_AccIface {
    String v(List<Account> rows);
}
class Sb_AccImpl implements Sb_AccIface {
    public String v(List<SObject> rows) { return String.valueOf(rows.size()); }
}
System.debug(new Sb_AccImpl().v(new List<Account>()));
