// The translated names of record types as a child subquery, and getSObjects on a record that has none.
try {
    List<RecordType> rts = Database.query('SELECT Name, (SELECT Value FROM Localization) FROM RecordType WHERE SobjectType = \'Sb_RtOne__c\'');
    System.debug('rows ' + rts.size());
    for (RecordType rt : rts) {
        List<SObject> kids = rt.getSObjects('Localization');
        System.debug(rt.Name + ' children ' + (kids == null ? 'null' : String.valueOf(kids.size())));
        try {
            for (SObject k : rt.getSObjects('Localization')) System.debug(k.get('Value'));
            System.debug('looped');
        } catch (Exception e) {
            System.debug('loop ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
RecordType plain = [SELECT Name FROM RecordType WHERE SobjectType = 'Sb_RtOne__c' LIMIT 1];
try {
    System.debug('not queried ' + plain.getSObjects('Localization'));
} catch (Exception e) {
    System.debug('not queried ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    for (SObject k : plain.getSObjects('Localization')) System.debug(k);
    System.debug('looped');
} catch (Exception e) {
    System.debug('loop ' + e.getTypeName() + ': ' + e.getMessage());
}
