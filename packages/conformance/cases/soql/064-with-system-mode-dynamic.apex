insert new Account(Name = 'Dyn S');
List<String> qs = new List<String>{
    'SELECT Name FROM Account WHERE Name = \'Dyn S\' WITH SYSTEM_MODE',
    'SELECT Name FROM Account WHERE Name = \'Dyn S\' WITH SYSTEM_MODE LIMIT 1',
    'SELECT Name FROM Account WHERE Name = \'Dyn S\' LIMIT 1 WITH SYSTEM_MODE',
    'SELECT Name FROM Account WITH SYSTEM_MODE WHERE Name = \'Dyn S\''
};
for (String q : qs) {
    try {
        System.debug(Database.query(q).size());
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' / ' + e.getMessage());
    }
}
