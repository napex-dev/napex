// A null written as a bind, with IN, NOT IN, = and != in Database.query (#352).
Savepoint sp = Database.setSavepoint();
insert new List<Account>{ new Account(Name = 'Sb_in', Site = 'apple', AccountNumber = '1'), new Account(Name = 'Sb_in', AccountNumber = '2') };
for (String written : new List<String>{ 'Site IN :null', 'Site NOT IN :null', 'Site = :null', 'Site != :null', 'Site IN null', 'Site NOT IN null', 'site in null', 'Site  IN  null' }) {
    try {
        String found = '';
        for (Account a : Database.query('SELECT AccountNumber FROM Account WHERE Name = \'Sb_in\' AND ' + written + ' ORDER BY AccountNumber')) found += a.AccountNumber;
        System.debug(written + ' {' + found + '}');
    } catch (Exception e) {
        System.debug(written + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Database.rollback(sp);
