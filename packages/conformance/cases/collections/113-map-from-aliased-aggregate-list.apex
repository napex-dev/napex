// new Map<String, SObject>(aggregate list) where a grouped column is aliased Id: the trick that turns a GROUP BY into a key set.
insert new List<Account>{ new Account(Name = 'Mag One', Industry = 'Banking'), new Account(Name = 'Mag Two', Industry = 'Banking'), new Account(Name = 'Mag Three', Industry = 'Energy'), new Account(Name = 'Mag Four') };
try {
    List<AggregateResult> rows = [SELECT Industry Id, COUNT(Id) n FROM Account WHERE Name LIKE 'Mag %' AND Industry != null GROUP BY Industry];
    System.debug('rows ' + rows.size());
    Map<String, SObject> m = new Map<String, SObject>(rows);
    List<String> keys = new List<String>(m.keySet());
    keys.sort();
    System.debug('keys ' + keys);
    System.debug('get ' + m.get('Banking')?.get('n'));
    System.debug('keySet size ' + m.keySet().size());
} catch (Exception e) { System.debug('aliased: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<AggregateResult> rows = [SELECT Industry, COUNT(Id) n FROM Account WHERE Name LIKE 'Mag %' GROUP BY Industry];
    Map<String, SObject> m = new Map<String, SObject>(rows);
    System.debug('not aliased size ' + m.size() + ' keys ' + m.keySet());
} catch (Exception e) { System.debug('not aliased: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<AggregateResult> rows = [SELECT COUNT(Id) n FROM Account WHERE Name LIKE 'Mag %'];
    Map<String, SObject> m = new Map<String, SObject>(rows);
    System.debug('single row size ' + m.size() + ' ' + m.keySet());
} catch (Exception e) { System.debug('single row: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<AggregateResult> rows = [SELECT Industry Id FROM Account WHERE Name LIKE 'Mag %' GROUP BY Industry];
    Map<String, SObject> m = new Map<String, SObject>(rows);
    System.debug('with a null group size ' + m.size() + ' containsKey(null) ' + m.containsKey(null));
} catch (Exception e) { System.debug('null group: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    List<AggregateResult> rows = [SELECT Name Id FROM Account WHERE Name LIKE 'Mag %' GROUP BY Name];
    Map<Id, SObject> m = new Map<Id, SObject>(rows);
    System.debug('Id-keyed over a non-Id alias ' + m.size());
} catch (Exception e) { System.debug('Id-keyed: ' + e.getTypeName() + ': ' + e.getMessage()); }
delete [SELECT Id FROM Account WHERE Name LIKE 'Mag %'];
