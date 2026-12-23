interface Sb_MapSoIface {
    String v(Map<Id, SObject> rows);
}
class Sb_MapSoImpl implements Sb_MapSoIface {
    public String v(Map<Id, Account> rows) { return String.valueOf(rows.size()); }
}
System.debug(new Sb_MapSoImpl().v(new Map<Id, Account>()));
