// A date function in each clause, with and without GROUP BY: which are accepted, the default names, null values, order and rollup.
Savepoint sp = Database.setSavepoint();
insert new List<Sb_Hist__c>{
    new Sb_Hist__c(Name = 'Sb_dc 1', Date__c = Date.newInstance(2031, 3, 15), When__c = Datetime.newInstanceGmt(2031, 3, 15, 3, 0, 0), Amount__c = 1),
    new Sb_Hist__c(Name = 'Sb_dc 2', Date__c = Date.newInstance(2031, 11, 2), When__c = Datetime.newInstanceGmt(2031, 11, 2, 12, 0, 0), Amount__c = 2),
    new Sb_Hist__c(Name = 'Sb_dc 3', Date__c = Date.newInstance(2032, 1, 4), When__c = Datetime.newInstanceGmt(2032, 1, 4, 20, 0, 0), Amount__c = 3),
    new Sb_Hist__c(Name = 'Sb_dc 4', Date__c = Date.newInstance(2032, 3, 1), When__c = Datetime.newInstanceGmt(2032, 3, 1, 1, 0, 0), Amount__c = 4),
    new Sb_Hist__c(Name = 'Sb_dc 5', Amount__c = 5)
};
List<String> queries = new List<String>{
    // SELECT without GROUP BY
    'SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\'',
    'SELECT Name, CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\'',
    'SELECT DAY_ONLY(When__c) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\'',
    'SELECT CALENDAR_MONTH(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\'',
    // SELECT with the field grouped in place of the function
    'SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY Date__c',
    'SELECT CALENDAR_MONTH(Date__c), Date__c FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY Date__c',
    'SELECT Date__c FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_MONTH(Date__c)',
    // WHERE and ORDER BY without GROUP BY
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' AND CALENDAR_MONTH(Date__c) = 3 ORDER BY Name',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' AND DAY_ONLY(When__c) = 2031-03-15',
    'SELECT COUNT() FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' AND HOUR_IN_DAY(convertTimezone(When__c)) = 20',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' ORDER BY CALENDAR_MONTH(Date__c)',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' ORDER BY DAY_IN_MONTH(Date__c) DESC NULLS LAST, Name',
    'SELECT Name FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' ORDER BY HOUR_IN_DAY(When__c), Name',
    'SELECT COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' AND CALENDAR_MONTH(Date__c) = 3',
    // GROUP BY and ORDER BY
    'SELECT CALENDAR_MONTH(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_MONTH(Date__c)',
    'SELECT CALENDAR_MONTH(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_MONTH(Date__c) ORDER BY CALENDAR_MONTH(Date__c) DESC',
    'SELECT CALENDAR_MONTH(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_MONTH(Date__c) ORDER BY CALENDAR_MONTH(Date__c) NULLS LAST',
    'SELECT DAY_ONLY(When__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY DAY_ONLY(When__c) ORDER BY DAY_ONLY(When__c) DESC',
    'SELECT CALENDAR_YEAR(Date__c), CALENDAR_MONTH(Date__c), SUM(Amount__c), MAX(Date__c) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_YEAR(Date__c), CALENDAR_MONTH(Date__c) ORDER BY CALENDAR_YEAR(Date__c), CALENDAR_MONTH(Date__c)',
    'SELECT COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_QUARTER(Date__c) ORDER BY CALENDAR_QUARTER(Date__c)',
    'SELECT CALENDAR_YEAR(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_YEAR(Date__c) ORDER BY COUNT(Id), CALENDAR_YEAR(Date__c)',
    'SELECT COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_YEAR(Date__c) ORDER BY CALENDAR_MONTH(Date__c)',
    'SELECT COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY Date__c ORDER BY CALENDAR_MONTH(Date__c)',
    'SELECT CALENDAR_MONTH(Date__c), calendar_month(Date__c) m, COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_MONTH(Date__c)',
    // HAVING
    'SELECT CALENDAR_YEAR(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_YEAR(Date__c) HAVING CALENDAR_YEAR(Date__c) = 2032',
    'SELECT DAY_ONLY(When__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY DAY_ONLY(When__c) HAVING DAY_ONLY(When__c) > 2031-12-31',
    'SELECT CALENDAR_YEAR(Date__c), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY CALENDAR_YEAR(Date__c) HAVING COUNT(Id) > 1 ORDER BY CALENDAR_YEAR(Date__c)',
    // ROLLUP
    'SELECT CALENDAR_YEAR(Date__c) y, CALENDAR_MONTH(Date__c) m, COUNT(Id) n, GROUPING(CALENDAR_MONTH(Date__c)) g FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY ROLLUP(CALENDAR_YEAR(Date__c), CALENDAR_MONTH(Date__c))',
    'SELECT DAY_ONLY(convertTimezone(When__c)), COUNT(Id) FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' GROUP BY DAY_ONLY(convertTimezone(When__c)) ORDER BY DAY_ONLY(convertTimezone(When__c))'
};
for (Integer i = 0; i < queries.size(); i++) {
    try {
        List<String> rows = new List<String>();
        for (SObject r : Database.query(queries[i])) {
            Map<String, Object> m = new Map<String, Object>(r.getPopulatedFieldsAsMap());
            m.remove('Id');
            m.remove('attributes');
            List<String> keys = new List<String>(m.keySet());
            keys.sort();
            List<String> parts = new List<String>();
            for (String k : keys) parts.add(k + '=' + m.get(k));
            rows.add(String.join(parts, ','));
        }
        // Without ORDER BY the order of the rows is not defined.
        if (!queries[i].contains('ORDER BY')) rows.sort();
        System.debug(i + ': ' + String.join(rows, ' | '));
    } catch (Exception e) {
        try {
            System.debug(i + ': ' + e.getTypeName() + ': ' + e.getMessage());
        } catch (Exception f) { System.debug(i + ': ?'); }
    }
}
try { System.debug('count ' + Database.countQuery('SELECT COUNT() FROM Sb_Hist__c WHERE Name LIKE \'Sb_dc%\' AND CALENDAR_MONTH(Date__c) = 3')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_MONTH(Date__c), DAY_ONLY(When__c), COUNT(Id) FROM Sb_Hist__c WHERE Name = 'Sb_dc 1' GROUP BY CALENDAR_MONTH(Date__c), DAY_ONLY(When__c)]) {
        System.debug(r);
    }
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c WHERE Name = 'Sb_dc 5' GROUP BY CALENDAR_MONTH(Date__c)]) {
        System.debug('null ' + r + ' keys ' + r.getPopulatedFieldsAsMap().keySet() + ' ' + r.get('m'));
    }
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Database.rollback(sp);
