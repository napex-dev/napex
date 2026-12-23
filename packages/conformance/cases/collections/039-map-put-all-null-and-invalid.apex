Map<String, String> m = new Map<String, String>{ 'a' => '1' };
Map<String, String> nothing = null;
try {
    m.putAll(nothing);
    System.debug(m);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
try {
    Map<String, Object> o = new Map<String, Object>();
    o.putAll(m);
    System.debug(o);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
Account a = new Account(Name = 'n');
insert a;
Map<Id, Account> byId = new Map<Id, Account>{ a.Id => a };
Map<Id, SObject> gen = new Map<Id, SObject>();
gen.putAll(byId);
System.debug(gen.size());
