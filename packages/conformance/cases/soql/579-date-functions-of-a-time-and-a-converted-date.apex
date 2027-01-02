// HOUR_IN_DAY and the other functions over a Time field, convertTimezone of a Date in WHERE, DAY_ONLY of a Date grouped, and ORDER BY a function of a grouped field.
Savepoint sp = Database.setSavepoint();
insert new Sb_Prior__c(Name = 'Sb_tm', Clock__c = Time.newInstance(23, 45, 0, 0));
insert new List<Sb_Hist__c>{
    new Sb_Hist__c(Name = 'Sb_cd a', Date__c = Date.newInstance(2031, 1, 1)),
    new Sb_Hist__c(Name = 'Sb_cd b', Date__c = Date.newInstance(2031, 3, 15)),
    new Sb_Hist__c(Name = 'Sb_cd c', Date__c = Date.newInstance(2032, 2, 29)),
    new Sb_Hist__c(Name = 'Sb_cd d', Date__c = Date.newInstance(2031, 3, 15))
};
try {
    for (AggregateResult r : [SELECT HOUR_IN_DAY(Clock__c) h, HOUR_IN_DAY(convertTimezone(Clock__c)) c FROM Sb_Prior__c WHERE Name = 'Sb_tm' GROUP BY HOUR_IN_DAY(Clock__c), HOUR_IN_DAY(convertTimezone(Clock__c))]) System.debug('time ' + r.get('h') + ' ' + r.get('c'));
} catch (Exception e) { System.debug('time converted: ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String q : new List<String>{
    'SELECT HOUR_IN_DAY(Clock__c) h FROM Sb_Prior__c WHERE Name = \'Sb_tm\' GROUP BY HOUR_IN_DAY(Clock__c)',
    'SELECT Name FROM Sb_Prior__c WHERE Name = \'Sb_tm\' AND HOUR_IN_DAY(Clock__c) = 23',
    'SELECT Name FROM Sb_Prior__c WHERE Name = \'Sb_tm\' AND HOUR_IN_DAY(convertTimezone(Clock__c)) = 23',
    'SELECT Name FROM Sb_Prior__c WHERE CALENDAR_MONTH(Clock__c) = 1',
    'SELECT Name FROM Sb_Prior__c WHERE DAY_ONLY(Clock__c) = TODAY',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' AND DAY_IN_MONTH(convertTimezone(Date__c)) = 1 ORDER BY Name',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' AND DAY_IN_MONTH(convertTimezone(Date__c)) = 31 ORDER BY Name',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' AND DAY_IN_MONTH(convertTimezone(Date__c)) = 15 ORDER BY Name',
    'SELECT COUNT(Id) h FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' GROUP BY DAY_ONLY(Date__c) ORDER BY COUNT(Id)',
    'SELECT Date__c h, COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' GROUP BY Date__c ORDER BY DAY_IN_MONTH(Date__c), Date__c',
    'SELECT Date__c h, COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_cd%\' GROUP BY Date__c ORDER BY CALENDAR_MONTH(Date__c) DESC, Date__c DESC'
}) {
    try {
        List<String> rows = new List<String>();
        for (SObject r : Database.query(q)) rows.add(String.valueOf(r.getPopulatedFieldsAsMap().containsKey('h') ? r.get('h') : r.get('Name')));
        System.debug(String.join(rows, ' | '));
    } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
}
Database.rollback(sp);
