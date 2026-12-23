insert new Account(Name = 'Dyn A');
List<String> qs = new List<String>{
    'SELECT Name FROM Account WHERE Name = \'Dyn A\' FOR UPDATE',
    'SELECT Name FROM Account WHERE Name = \'Dyn A\' WITH USER_MODE',
    'SELECT Name FROM Account WHERE Name = \'Dyn A\' WITH SECURITY_ENFORCED',
    'SELECT Name FROM Account WHERE Name = \'Dyn A\' LIMIT 1 OFFSET 0'
};
for (String q : qs) {
    try {
        System.debug(Database.query(q).size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' / ' + e.getMessage());
    }
}
