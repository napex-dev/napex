// What a multi-select picklist saves of a value a before trigger assigns: only separators, empty entries, out of order and another case.
// classes/Dml_MultiTrg assigns the record's Note__c and prints what the after triggers see.
for (String text : new List<String>{ ';', 'Red;', 'Blue;;red', 'x;;Red;' }) {
    Sb_Nest__c r = new Sb_Nest__c(Name = 'mp-', Note__c = text);
    insert r;
    Sb_Nest__c back = [SELECT Multi__c FROM Sb_Nest__c WHERE Id = :r.Id];
    System.debug('[' + text + '] saved ' + (back.Multi__c == null ? 'null' : '[' + back.Multi__c + ']') + ' in memory ' + r.Multi__c);
}
