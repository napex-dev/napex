// Group takes no trigger in the org (SObject type does not allow triggers). Delete of a plain Group, of the Group a role owns, and of the role whose Groups go with it.
Integer s0 = Limits.getDmlStatements();
Group plain = new Group(Name = 'Ord Plain', Type = 'Regular');
insert plain;
System.debug('1 insert plain: statements=' + (Limits.getDmlStatements() - s0));
s0 = Limits.getDmlStatements();
delete plain;
System.debug('2 delete plain: statements=' + (Limits.getDmlStatements() - s0));
UserRole role = new UserRole(Name = 'Ord Role', DeveloperName = 'Ord_Role');
insert role;
List<Group> owned = [SELECT Id, Type FROM Group WHERE RelatedId = :role.Id ORDER BY Type];
System.debug('3 groups of the role: ' + owned.size() + ' ' + (owned.isEmpty() ? '' : owned[0].Type));
s0 = Limits.getDmlStatements();
Database.DeleteResult dr = Database.delete(owned[0].Id, false);
System.debug('4 delete the role group: success=' + dr.isSuccess() + ' statements=' + (Limits.getDmlStatements() - s0) + ' ' + (dr.isSuccess() ? '' : dr.getErrors()[0].getStatusCode() + ' | ' + dr.getErrors()[0].getMessage()));
s0 = Limits.getDmlStatements();
delete role;
System.debug('5 delete the role: statements=' + (Limits.getDmlStatements() - s0));
System.debug('6 groups left: ' + [SELECT COUNT() FROM Group WHERE RelatedId = :role.Id]);
