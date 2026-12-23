interface Sb_MapAccIface {
    String v(Map<Id, Account> rows);
}
class Sb_MapAccImpl implements Sb_MapAccIface {
    public String v(Map<Id, SObject> rows) { return String.valueOf(rows.size()); }
}
System.debug(new Sb_MapAccImpl().v(new Map<Id, Account>()));
