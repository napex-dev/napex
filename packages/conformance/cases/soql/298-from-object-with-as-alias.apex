// An alias of the queried object written with AS and without it.
insert new Account(Name = 'Sb_Alias');
for (Account a : [SELECT x.Name FROM Account AS x WHERE x.Name = 'Sb_Alias' ORDER BY x.Name]) System.debug('as ' + a.Name);
for (Account a : [SELECT x.Id, Name, x.Owner.Name FROM Account as x WHERE x.Name = 'Sb_Alias']) System.debug('lower ' + a.Name + ' ' + (a.Owner.Name != null));
for (Account a : [SELECT x.Name FROM Account x WHERE x.Name = 'Sb_Alias']) System.debug('bare ' + a.Name);
for (String q : new List<String>{
    'SELECT x.Name FROM Account AS x WHERE x.Name = \'Sb_Alias\'',
    'SELECT COUNT() FROM Account AS x',
    'SELECT Account.Name FROM Account AS x',
    'SELECT x.Name, (SELECT c.LastName FROM x.Contacts AS c) FROM Account AS x'
}) {
    try {
        Integer n = q.contains('COUNT()') ? Database.countQuery(q) : Database.query(q).size();
        System.debug('ok ' + n);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
