// Deleting a role removes its groups. What a query for the deleted group Ids and ALL ROWS then see.
UserRole r = new UserRole(Name = 'Sb Role Gone', DeveloperName = 'Sb_Role_Gone');
insert r;
List<Id> ids = new List<Id>();
for (Group g : [SELECT Id FROM Group WHERE RelatedId = :r.Id]) ids.add(g.Id);
System.debug('before ' + ids.size());
delete r;
System.debug('by related ' + [SELECT COUNT() FROM Group WHERE RelatedId = :r.Id]);
System.debug('by id ' + [SELECT COUNT() FROM Group WHERE Id IN :ids]);
System.debug('all rows ' + [SELECT COUNT() FROM Group WHERE Id IN :ids ALL ROWS]);
System.debug('role gone ' + [SELECT COUNT() FROM UserRole WHERE Id = :r.Id]);
