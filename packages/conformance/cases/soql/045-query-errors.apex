List<String> qs = new List<String>{
    'SELECT Nope__c FROM Account',
    'SELECT Name FROM NopeObject__c',
    'SELECT Name FROM',
    'SELECT Name FROM Account WHERE',
    'SELECT Name FROM Account WHERE Nope__c = 1',
    'SELECT Name FROM Account ORDER BY Nope__c',
    'SELECT Account.Nope__c FROM Contact',
    ''
};
for (String q : qs) {
    try {
        Database.query(q);
        System.debug('ok ' + q);
    } catch (Exception e) {
        System.debug(e.getTypeName() + ' / ' + e.getMessage());
    }
}
