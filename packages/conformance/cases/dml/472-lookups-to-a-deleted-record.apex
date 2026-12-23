// Lookups that name a deleted record: what a child holds after the delete and after the undelete, and what two records that name each other see in their delete triggers (Dml_NestLookupTrg).
Sb_Parent__c p = new Sb_Parent__c(Name = 'lookup parent');
insert p;
Sb_Rule__c child = new Sb_Rule__c(Name = 'lookup child', Req__c = 'r', ReqPick__c = 'one', Parent__c = p.Id);
insert child;
delete p;
Sb_Rule__c back = [SELECT Parent__c, Parent__r.Name FROM Sb_Rule__c WHERE Id = :child.Id];
System.debug('after delete ' + back.Parent__c + ' ' + back.Parent__r + ' in memory ' + (child.Parent__c != null));
System.debug('found by parent ' + [SELECT COUNT() FROM Sb_Rule__c WHERE Parent__c = :p.Id]);
undelete p;
System.debug('after undelete ' + ([SELECT Parent__c FROM Sb_Rule__c WHERE Id = :child.Id].Parent__c == p.Id));

Sb_Nest__c a = new Sb_Nest__c(Name = 'lk-a');
Sb_Nest__c b = new Sb_Nest__c(Name = 'lk-b');
insert new List<Sb_Nest__c>{ a, b };
a.Peer__c = b.Id;
b.Peer__c = a.Id;
update new List<Sb_Nest__c>{ a, b };
Dml_NestLog.names.put(a.Id, 'a');
Dml_NestLog.names.put(b.Id, 'b');
delete a;
for (String line : Dml_NestLog.log) System.debug(line);
for (Sb_Nest__c r : [SELECT Name, Peer__c, IsDeleted FROM Sb_Nest__c WHERE Id IN (:a.Id, :b.Id) ORDER BY Name ALL ROWS]) {
    System.debug('row ' + r.Name + ' peer ' + Dml_NestLog.named(r.Peer__c) + ' deleted ' + r.IsDeleted);
}
undelete a;
for (Sb_Nest__c r : [SELECT Name, Peer__c, IsDeleted FROM Sb_Nest__c WHERE Id IN (:a.Id, :b.Id) ORDER BY Name ALL ROWS]) {
    System.debug('undeleted ' + r.Name + ' peer ' + Dml_NestLog.named(r.Peer__c) + ' deleted ' + r.IsDeleted);
}
