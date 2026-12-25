// What a child subquery of an ALL ROWS query returns of deleted children.
Account a = new Account(Name = 'Sb_ar a');
Account gone = new Account(Name = 'Sb_ar gone');
insert new List<Account>{ a, gone };
List<Contact> cons = new List<Contact>{
    new Contact(LastName = 'kept', AccountId = a.Id),
    new Contact(LastName = 'deleted', AccountId = a.Id),
    new Contact(LastName = 'cascaded', AccountId = gone.Id)
};
insert cons;
delete cons[1];
delete gone;
for (Account x : [SELECT Name, (SELECT LastName, IsDeleted FROM Contacts ORDER BY LastName) FROM Account WHERE Id IN (:a.Id, :gone.Id) ORDER BY Name ALL ROWS]) {
    System.debug(x.Name + ' ' + x.Contacts);
    for (Contact c : x.Contacts) System.debug(c.LastName + ' ' + c.IsDeleted);
}
for (Account x : [SELECT (SELECT LastName FROM Contacts ORDER BY LastName) FROM Account WHERE Id = :a.Id]) {
    System.debug('plain ' + x.Contacts.size());
}
