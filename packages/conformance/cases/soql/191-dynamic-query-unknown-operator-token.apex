// The token a SOQL syntax error names when a WHERE condition has a word where an operator belongs (dlrs: `StageName Equals Won`).
List<String> queries = new List<String>{
    'SELECT Id FROM Sb_Parent__c WHERE Name Equals Won',
    'SELECT Id FROM Sb_Parent__c WHERE Name Equals \'Won\'',
    'SELECT Id FROM Sb_Parent__c WHERE Name Foo Bar',
    'SELECT Id FROM Sb_Parent__c WHERE Score__c Bar 1',
    'SELECT Id FROM Sb_Parent__c WHERE Name = \'a\' AND Score__c Bar 1',
    'SELECT Id FROM Sb_Parent__c WHERE (Score__c Bar 1)',
    'SELECT Id FROM Sb_Parent__c WHERE (Name = \'a\' AND (Score__c Bar 1))',
    'SELECT Id FROM Sb_Parent__c WHERE Name Contains \'a\'',
    'SELECT Id FROM Sb_Parent__c WHERE Name == \'a\'',
    'SELECT Id FROM Sb_Parent__c WHERE Name Equals',
    'SELECT Id FROM Sb_Parent__c WHERE Name Equals Won AND Score__c = 1',
    'SELECT Id FROM Sb_Parent__c WHERE Name = Won'
};
for (String q : queries) {
    try {
        Database.query(q);
        System.debug('ok: ' + q);
    } catch (Exception e) {
        System.debug(q + ' => ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
