insert new Account(Name = 'Agg Er A', NumberOfEmployees = 10, Industry = 'Energy');
String[] queries = new String[]{
    'SELECT Industry FROM Account WHERE Name = \'Agg Er A\' HAVING Industry = \'Energy\'',
    'SELECT SUM(Name) FROM Account',
    'SELECT AVG(Industry) FROM Account',
    'SELECT MIN(Nope__c) FROM Account',
    'SELECT COUNT(Nope__c) FROM Account',
    'SELECT Industry, COUNT(Id) FROM Account GROUP BY Nope__c',
    'SELECT Industry, COUNT(Id) c FROM Account GROUP BY Industry HAVING SUM(Nope__c) > 1',
    'SELECT Industry, COUNT(Id) c FROM Account GROUP BY Industry HAVING c > 1',
    'SELECT COUNT(Id), COUNT(Id) FROM Account',
    'SELECT COUNT(Id) c, SUM(NumberOfEmployees) c FROM Account',
    'SELECT Id, COUNT(Id) FROM Account GROUP BY Id',
    'SELECT Industry, SUM(NumberOfEmployees) FROM Account GROUP BY Industry HAVING SUM(NumberOfEmployees) = \'abc\''
};
for (String q : queries) {
    try {
        List<SObject> rows = Database.query(q);
        System.debug('ok ' + rows.size() + ' ' + q);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' / ' + e.getMessage() + ' // ' + q);
    }
}
