interface Sb_SoIface {
    String v(List<SObject> rows);
}
class Sb_SoImpl implements Sb_SoIface {
    public String v(List<Account> rows) { return String.valueOf(rows.size()); }
}
System.debug(new Sb_SoImpl().v(new List<Account>{ new Account(Name = 'a') }));
