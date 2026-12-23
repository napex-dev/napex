// An empty value list in dynamic SOQL: IN () and NOT IN (), alone and inside AND and OR.
insert new Account(Name = 'Sb_empty');
for (String filter : new List<String>{
    'Name IN ()',
    'Name NOT IN ()',
    'Name = \'Sb_empty\' AND Name IN ()',
    'Name = \'Sb_empty\' OR Name IN ()',
    'Name = \'Sb_empty\' AND Name NOT IN ()',
    'Name IN ( )',
    'Id IN ()',
    'Name IN (\'\')'
}) {
    try {
        System.debug(filter + ' => ' + Database.query('SELECT Id FROM Account WHERE ' + filter).size());
    } catch (Exception e) {
        System.debug(filter + ' => ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
