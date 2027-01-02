// What stands on the other side of a date function in WHERE: operators, binds of each type, null, date literals, and the field's own null.
Savepoint sp = Database.setSavepoint();
insert new List<Sb_Hist__c>{
    new Sb_Hist__c(Name = 'Sb_dq today', When__c = Datetime.newInstanceGmt(Date.today(), Time.newInstance(12, 0, 0, 0))),
    new Sb_Hist__c(Name = 'Sb_dq mar', Date__c = Date.newInstance(2031, 3, 15), When__c = Datetime.newInstanceGmt(2031, 3, 15, 3, 0, 0)),
    new Sb_Hist__c(Name = 'Sb_dq nov', Date__c = Date.newInstance(2031, 11, 2), When__c = Datetime.newInstanceGmt(2031, 11, 2, 12, 0, 0)),
    new Sb_Hist__c(Name = 'Sb_dq null')
};
List<String> conditions = new List<String>{
    'CALENDAR_MONTH(Date__c) != 3',
    'CALENDAR_MONTH(Date__c) < 4',
    'CALENDAR_MONTH(Date__c) >= 3',
    'CALENDAR_MONTH(Date__c) IN (3, 11)',
    'CALENDAR_MONTH(Date__c) NOT IN (3)',
    'CALENDAR_MONTH(Date__c) = null',
    'CALENDAR_MONTH(Date__c) != null',
    'CALENDAR_MONTH(Date__c) < null',
    'CALENDAR_MONTH(Date__c) IN (3, null)',
    '(NOT CALENDAR_MONTH(Date__c) = 3)',
    'CALENDAR_MONTH(Date__c) = 13',
    'CALENDAR_MONTH(Date__c) = -1',
    'CALENDAR_MONTH(Date__c) = 3.0',
    'CALENDAR_MONTH(Date__c) = 3.5',
    'CALENDAR_MONTH(Date__c) = \'3\'',
    'CALENDAR_MONTH(Date__c) = true',
    'CALENDAR_MONTH(Date__c) = 2031-03-15',
    'CALENDAR_MONTH(Date__c) = THIS_MONTH',
    'CALENDAR_MONTH(Date__c) LIKE \'3\'',
    'DAY_ONLY(When__c) != 2031-03-15',
    'DAY_ONLY(When__c) > 2031-03-15',
    'DAY_ONLY(When__c) IN (2031-03-15, 2031-11-02)',
    'DAY_ONLY(When__c) = null',
    'DAY_ONLY(When__c) = TODAY',
    'DAY_ONLY(When__c) > TODAY',
    'DAY_ONLY(When__c) = LAST_N_DAYS:3',
    'DAY_ONLY(When__c) < NEXT_YEAR',
    'DAY_ONLY(When__c) = 2031-03-15T03:00:00Z',
    'DAY_ONLY(When__c) = 2031',
    'DAY_ONLY(When__c) = \'2031-03-15\'',
    'DAY_ONLY(convertTimezone(When__c)) = 2031-03-14',
    'HOUR_IN_DAY(convertTimezone(When__c)) = 20',
    'toLabel(CALENDAR_MONTH(Date__c)) = 3'
};
for (String c : conditions) {
    try {
        List<String> names = new List<String>();
        for (Sb_Hist__c r : Database.query('SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dq%\' AND ' + c + ' ORDER BY Name')) names.add(r.Name.removeStart('Sb_dq '));
        System.debug(c + ' -> ' + String.join(names, ' '));
    } catch (Exception e) { System.debug(c + ' -> ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Map<String, Object> binds = new Map<String, Object>{
    'Integer' => 3, 'Long' => 3L, 'Decimal' => 3.0, 'Double' => Double.valueOf('3'), 'fraction' => 3.5, 'String' => '3', 'Date' => Date.newInstance(2031, 3, 15),
    'Datetime' => Datetime.newInstanceGmt(2031, 3, 15, 3, 0, 0), 'Boolean' => true, 'null' => null,
    'Integers' => new List<Integer>{ 3, 11 }, 'Decimals' => new Set<Decimal>{ 3.0 }, 'Strings' => new List<String>{ '3' }, 'Dates' => new List<Date>{ Date.newInstance(2031, 3, 15) }
};
for (String field : new List<String>{ 'CALENDAR_MONTH(Date__c)', 'DAY_ONLY(When__c)' }) {
    for (String k : binds.keySet()) {
        String op = k.endsWith('s') ? ' IN :v' : ' = :v';
        try {
            List<SObject> found = Database.queryWithBinds('SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dq%\' AND ' + field + op + ' ORDER BY Name', new Map<String, Object>{ 'v' => binds.get(k) }, AccessLevel.USER_MODE);
            List<String> names = new List<String>();
            for (SObject r : found) names.add(((String) r.get('Name')).removeStart('Sb_dq '));
            System.debug(field + ' ' + k + ' -> ' + String.join(names, ' '));
        } catch (Exception e) { System.debug(field + ' ' + k + ' -> ' + e.getTypeName() + ': ' + e.getMessage()); }
    }
}
Date d = Date.newInstance(2031, 3, 15);
Integer m = 3;
try { System.debug('static date bind ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name LIKE 'Sb_dq%' AND DAY_ONLY(When__c) = :d]); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('static integer bind ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name LIKE 'Sb_dq%' AND CALENDAR_MONTH(Date__c) IN (:m, 11)]); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('static literal ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name LIKE 'Sb_dq%' AND DAY_ONLY(When__c) = TODAY]); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Database.rollback(sp);
