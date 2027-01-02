// A blank beside a value in INCLUDES and EXCLUDES through a missing parent, alone and under OR. Rows as in soql/581 (spec #418).
Savepoint sp = Database.setSavepoint();
Sb_Prior__c g1 = new Sb_Prior__c(Name = 'g1', Flag__c = true, Text__c = 'x1', Amount__c = 5, Multi__c = 'Red');
Sb_Prior__c g0 = new Sb_Prior__c(Name = 'g0');
insert new List<Sb_Prior__c>{ g1, g0 };
Sb_Prior__c p0 = new Sb_Prior__c(Name = 'p0');
Sb_Prior__c p1 = new Sb_Prior__c(Name = 'p1', Flag__c = true, Text__c = 'x1', Amount__c = 5, Multi__c = 'Red', Kin__c = g1.Id);
Sb_Prior__c p2 = new Sb_Prior__c(Name = 'p2', Kin__c = g0.Id);
insert new List<Sb_Prior__c>{ p0, p1, p2 };
insert new List<Sb_Prior__c>{ new Sb_Prior__c(Name = 'n'), new Sb_Prior__c(Name = 'b', Kin__c = p0.Id), new Sb_Prior__c(Name = 'f', Kin__c = p1.Id), new Sb_Prior__c(Name = 'g', Kin__c = p2.Id) };
for (String cond : new List<String>{
    'Kin__r.Multi__c EXCLUDES (\'\', \'Red\')',
    'Kin__r.Multi__c EXCLUDES (\'\', \'Red\') OR Kin__r.Flag__c = false',
    'Kin__r.Multi__c EXCLUDES (\'\', \'Red\') OR Kin__r.Flag__c = true',
    'Kin__r.Multi__c EXCLUDES (\'\', \'Red\') OR Name = \'n\'',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\', \'Red\'))',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\', \'Red\')) OR Kin__r.Flag__c = false',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\', \'Red\')) OR Kin__r.Flag__c = true',
    '(NOT Kin__r.Multi__c EXCLUDES (\'\', \'Red\')) OR Name = \'n\'',
    'Kin__r.Multi__c INCLUDES (\'\', \'Red\')',
    'Kin__r.Multi__c INCLUDES (\'\', \'Red\') OR Kin__r.Flag__c = false',
    'Kin__r.Multi__c INCLUDES (\'\', \'Red\') OR Kin__r.Flag__c = true',
    'Kin__r.Multi__c INCLUDES (\'\', \'Red\') OR Name = \'n\'',
    '(NOT Kin__r.Multi__c INCLUDES (\'\', \'Red\'))',
    '(NOT Kin__r.Multi__c INCLUDES (\'\', \'Red\')) OR Kin__r.Flag__c = false',
    '(NOT Kin__r.Multi__c INCLUDES (\'\', \'Red\')) OR Kin__r.Flag__c = true',
    '(NOT Kin__r.Multi__c INCLUDES (\'\', \'Red\')) OR Name = \'n\''
}) {
    try {
        String found = '';
        for (SObject r : Database.query('SELECT Name FROM Sb_Prior__c WHERE Name IN (\'n\', \'b\', \'f\', \'g\') AND (' + cond + ') ORDER BY Name')) found += (String) r.get('Name');
        System.debug(cond + ' -> ' + found);
    } catch (Exception e) {
        System.debug(cond + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Database.rollback(sp);
