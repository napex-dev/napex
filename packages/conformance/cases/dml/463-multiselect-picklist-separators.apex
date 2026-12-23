// What a multi-select picklist saves of text that is only separators, or has empty, repeated or out of order entries.
for (String text : new List<String>{ ';', ';;', ' ; ', '', 'Red;', ';Red', 'Red;;Blue', 'Blue;Red', 'Red;Red', ' Red ; Blue ', 'red;BLUE', 'x;', ';y;Red' }) {
    Sb_Changed__c r = new Sb_Changed__c(Name = 'ms', Watch__c = 'ms', Multi__c = text);
    try {
        insert r;
        Sb_Changed__c back = [SELECT Multi__c FROM Sb_Changed__c WHERE Id = :r.Id];
        System.debug('[' + text + '] saved ' + (back.Multi__c == null ? 'null' : '[' + back.Multi__c + ']') + ' in memory [' + r.Multi__c + ']');
    } catch (Exception e) {
        System.debug('[' + text + ']: ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Sb_Changed__c u = new Sb_Changed__c(Name = 'msu', Watch__c = 'msu', Multi__c = 'Red');
insert u;
u.Multi__c = ';';
update u;
System.debug('updated to separator ' + [SELECT Multi__c FROM Sb_Changed__c WHERE Id = :u.Id].Multi__c);
System.debug('null rows ' + [SELECT COUNT() FROM Sb_Changed__c WHERE Watch__c = 'msu' AND Multi__c = null]);
