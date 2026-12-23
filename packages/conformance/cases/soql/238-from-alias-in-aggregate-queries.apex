// An alias in FROM qualifies the arguments of aggregates, GROUP BY, HAVING and ORDER BY; the columns are named without it.
Account acc = new Account(Name = 'Sb_alg acc');
insert acc;
insert new List<Contact>{
    new Contact(LastName = 'Sb_alg b', AccountId = acc.Id),
    new Contact(LastName = 'Sb_alg a', AccountId = acc.Id),
    new Contact(LastName = 'Sb_alg c')
};
for (AggregateResult r : [SELECT c.Account.Name, COUNT(c.Id) n, MAX(c.LastName) FROM Contact c WHERE c.LastName LIKE 'Sb_alg%' GROUP BY c.Account.Name HAVING COUNT(c.Id) > 0 ORDER BY c.Account.Name NULLS LAST]) {
    System.debug(r.get('Name') + ' ' + r.get('n') + ' ' + r.get('expr0'));
}
for (AggregateResult r : [SELECT c.LastName, MIN(c.Account.Name) top FROM Contact c WHERE c.LastName LIKE 'Sb_alg%' GROUP BY c.LastName HAVING c.LastName != null ORDER BY c.LastName]) {
    System.debug(r.get('LastName') + ' ' + r.get('top'));
}
for (String q : new List<String>{
    'SELECT c.LastName, COUNT(c.Id) FROM Contact c WHERE c.LastName LIKE \'Sb_alg%\' GROUP BY c.LastName ORDER BY c.LastName LIMIT 1',
    'SELECT c.LastName ln, COUNT(Id) n FROM Contact c WHERE LastName LIKE \'Sb_alg%\' GROUP BY c.LastName ORDER BY c.LastName LIMIT 1',
    'SELECT COUNT(c.Id), COUNT_DISTINCT(c.AccountId) FROM Contact c WHERE c.LastName LIKE \'Sb_alg%\''
}) {
    try {
        List<AggregateResult> found = Database.query(q);
        Map<String, Object> m = found[0].getPopulatedFieldsAsMap();
        System.debug(found.size() + ' ' + JSON.serialize(m));
    } catch (Exception e) {
        System.debug(e.getTypeName() + ': ' + e.getMessage());
    }
}
