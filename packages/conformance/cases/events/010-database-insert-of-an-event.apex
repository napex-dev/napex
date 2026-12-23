// The other ways to save a platform event as a record, through SObject-typed values (a typed Sb_Event__e argument does not compile): Database.insert partial and all or none, update, delete and a dynamic query.
Evt_Log.mode = '';
List<SObject> l = new List<SObject>{ new Sb_Event__e(Note__c = 'x') };
Integer s0 = Limits.getDmlStatements();
Integer r0 = Limits.getDmlRows();
Integer p0 = Limits.getPublishImmediateDML();
try {
    List<Database.SaveResult> r = Database.insert(l, false);
    System.debug('A list partial: ' + r[0].isSuccess() + ' id=' + r[0].getId() + ' status=' + r[0].getErrors()[0].getStatusCode());
} catch (Exception e) { System.debug('A ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('counts: statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0) + ' publishImmediate=' + (Limits.getPublishImmediateDML() - p0));
SObject s = new Sb_Event__e(Note__c = 'y');
try {
    Database.SaveResult r = Database.insert(s, false);
    System.debug('B single partial: ' + r.isSuccess() + ' id=' + r.getId() + ' status=' + r.getErrors()[0].getStatusCode());
} catch (Exception e) { System.debug('B ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    Database.SaveResult r = Database.insert(s);
    System.debug('B2 single all or none: ' + r.isSuccess());
} catch (Exception e) { System.debug('B2 ' + e.getTypeName() + ': ' + e.getMessage()); }
try { update s; } catch (Exception e) { System.debug('C update ' + e.getTypeName() + ': ' + e.getMessage()); }
try { delete s; } catch (Exception e) { System.debug('D delete ' + e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug('E query ' + Database.query('SELECT Id FROM Sb_Event__e').size()); } catch (Exception e) { System.debug('E query ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('F delivered so far ' + Evt_Log.runs);
