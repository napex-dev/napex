// FROM Contact c, c.Account a: the second name is an alias of a parent path.
Account acc = new Account(Name = 'Sb_alc acc');
insert acc;
insert new List<Contact>{
    new Contact(LastName = 'Sb_alc b', AccountId = acc.Id),
    new Contact(LastName = 'Sb_alc c')
};
for (Contact c : [SELECT c.LastName, a.Name FROM Contact c, c.Account a WHERE c.LastName LIKE 'Sb_alc%' ORDER BY a.Name NULLS LAST]) {
    System.debug(c.LastName + ' ' + c.Account?.Name);
}
System.debug([SELECT COUNT() FROM Contact c, c.Account a WHERE a.Name = 'Sb_alc acc']);
for (String q : new List<String>{
    'SELECT LastName, a.Name, a.Owner.Alias FROM Contact c, c.Account a WHERE a.Name = \'Sb_alc acc\'',
    'SELECT LastName, o.Alias FROM Contact c, c.Account a, a.Owner o WHERE a.Name = \'Sb_alc acc\'',
    'SELECT LastName, a.Name FROM Contact, Contact.Account a WHERE a.Name = \'Sb_alc acc\'',
    'SELECT c.LastName FROM Contact c, b.Account a',
    'SELECT c.LastName FROM Contact c, c.Nope a'
}) {
    try {
        List<SObject> found = Database.query(q);
        System.debug(found.size() + ' ' + String.valueOf(found[0]).replaceAll('[a-zA-Z0-9]{18}', 'ID').replaceAll('Alias=[^,}]+', 'Alias=X'));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
