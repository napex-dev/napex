// A checkbox read through a relationship that holds no record, after a query and on a new record.
insert new Contact(LastName = 'Sbu');
insert new Task(Subject = 'sbu');
Contact c = [SELECT Account.IsDeleted, Account.Name, Account.Owner.IsActive, ReportsTo.IsEmailBounced FROM Contact WHERE LastName = 'Sbu'];
System.debug(c.Account == null);
System.debug(c.Account.IsDeleted);
System.debug(c.Account.Name);
System.debug(c.Account.Owner.IsActive);
System.debug(c.ReportsTo.IsEmailBounced);
Task t = [SELECT What.Name, Who.Name FROM Task WHERE Subject = 'sbu'];
System.debug(t.What.Name);
Contact n = new Contact();
System.debug(n.Account.IsDeleted);
System.debug(n.Owner.IsActive);
Contact plain = [SELECT Id FROM Contact WHERE LastName = 'Sbu'];
try {
    System.debug(plain.Account.IsDeleted);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
delete [SELECT Id FROM Contact WHERE LastName = 'Sbu'];
delete [SELECT Id FROM Task WHERE Subject = 'sbu'];
