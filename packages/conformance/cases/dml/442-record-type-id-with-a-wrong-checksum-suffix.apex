// An 18-character Id whose last three characters do not follow from the first fifteen, as a lookup value.
String bad = '0120x00000QF099999';
try { Id x = bad; System.debug(x); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try {
    Sb_RtOne__c o = new Sb_RtOne__c(RecordTypeId = bad, Stage__c = 'A');
    System.debug(o.RecordTypeId);
    Database.SaveResult r = Database.insert(o, false);
    System.debug(r.isSuccess());
    for (Database.Error e : r.getErrors()) {
        System.debug(e.getStatusCode() + ' ' + e.getMessage() + ' ' + e.getFields());
    }
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
