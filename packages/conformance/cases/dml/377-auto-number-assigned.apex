// A value an auto number field carries past the compiler: put() refuses it, a save ignores it, and an upsert keyed on the field finds no key.
Sb_Auto__c a = new Sb_Auto__c(Name = 'one');
try {
    a.put('Ref__c', 'x');
} catch (Exception e) {
    System.debug(e.getTypeName());
    System.debug(e.getMessage());
}
Sb_Auto__c j = (Sb_Auto__c) JSON.deserialize('{"attributes":{"type":"Sb_Auto__c"},"Name":"j","Ref__c":"mine"}', Sb_Auto__c.class);
insert j;
System.debug(j.Ref__c);
String stored = [SELECT Ref__c FROM Sb_Auto__c WHERE Id = :j.Id].Ref__c;
System.debug(stored.startsWith('REF-'));

Sb_Auto__c changed = (Sb_Auto__c) JSON.deserialize('{"attributes":{"type":"Sb_Auto__c"},"Id":"' + j.Id + '","Ref__c":"mine"}', Sb_Auto__c.class);
update changed;
System.debug([SELECT Ref__c FROM Sb_Auto__c WHERE Id = :j.Id].Ref__c == stored);

Sb_Auto__c found = [SELECT Name, Ref__c FROM Sb_Auto__c WHERE Id = :j.Id];
Sb_Auto__c keyed = found.clone(false, true, false, true);
Database.UpsertResult result = Database.upsert(keyed, Sb_Auto__c.Ref__c, false);
System.debug(result.isSuccess());
for (Database.Error e : result.getErrors()) {
    System.debug(e.getStatusCode());
    System.debug(e.getMessage());
}
