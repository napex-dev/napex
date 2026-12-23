// What Database.query raises for a WHERE clause that is not SOQL, or that names a column the object lacks (dlrs shows the message to the user).
Set<String> exts = new Set<String>{ 'x' };
List<String> queries = new List<String>{
    'SELECT Id FROM Sb_Parent__c WHERE Stage = \'Won\'',
    'SELECT Id FROM Sb_Parent__c WHERE (Name Equals Won)',
    'SELECT Sum(Score__c) lre0 FROM Sb_Parent__c WHERE Ext__c in :exts AND (Name Equals Won) GROUP BY Ext__c',
    'SELECT Sum(Score__c) lre0 FROM Sb_Parent__c WHERE Ext__c in :exts AND (Stage = \'Won\') GROUP BY Ext__c',
    'SELECT Id FROM Sb_Parent__c WHERE Name = ',
    'SELECT Id FROM Sb_Parent__c WHERE Name = \'a\' AND',
    'SELECT Id FROM Sb_Parent__c WHERE (Name = \'a\''
};
for (String q : queries) {
    try {
        Database.query(q);
        System.debug('ok: ' + q);
    } catch (Exception e) {
        System.debug(q + ' => ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
