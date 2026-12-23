// Database.upsert(List, SObjectField, AccessLevel) on an external id: rows are matched by the external id, the first run inserts, the second updates.
List<Sb_Parent__c> first = new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Ue One', Ext__c = 'ue-1', Score__c = 1),
    new Sb_Parent__c(Name = 'Ue Two', Ext__c = 'ue-2', Score__c = 2)
};
try {
    List<Database.UpsertResult> r1 = Database.upsert(first, Sb_Parent__c.Ext__c, AccessLevel.USER_MODE);
    System.debug('first ' + r1.size() + ' ' + r1[0].isSuccess() + ' created ' + r1[0].isCreated() + ' ' + r1[1].isCreated());
    System.debug('ids set ' + (first[0].Id != null) + ' ' + (first[1].Id != null) + ' result id matches ' + (r1[0].getId() == first[0].Id));
} catch (Exception e) { System.debug('first: ' + e.getTypeName() + ': ' + e.getMessage()); }
Id firstId = first[0].Id;
List<Sb_Parent__c> second = new List<Sb_Parent__c>{
    new Sb_Parent__c(Name = 'Ue One changed', Ext__c = 'ue-1', Score__c = 10),
    new Sb_Parent__c(Name = 'Ue Three', Ext__c = 'ue-3', Score__c = 3)
};
try {
    List<Database.UpsertResult> r2 = Database.upsert(second, Sb_Parent__c.Ext__c, AccessLevel.USER_MODE);
    System.debug('second ' + r2[0].isCreated() + ' ' + r2[1].isCreated());
    System.debug('matched the first row ' + (second[0].Id == firstId) + ' result id ' + (r2[0].getId() == firstId));
} catch (Exception e) { System.debug('second: ' + e.getTypeName() + ': ' + e.getMessage()); }
for (Sb_Parent__c p : [SELECT Name, Ext__c, Score__c FROM Sb_Parent__c WHERE Ext__c LIKE 'ue-%' ORDER BY Ext__c]) {
    System.debug(p.Ext__c + ' ' + p.Name + ' ' + p.Score__c);
}
try {
    List<Database.UpsertResult> none = Database.upsert(new List<Sb_Parent__c>(), Sb_Parent__c.Ext__c, AccessLevel.USER_MODE);
    System.debug('empty ' + none.size());
} catch (Exception e) { System.debug('empty: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Sb_Parent__c WHERE Ext__c LIKE 'ue-%'];
