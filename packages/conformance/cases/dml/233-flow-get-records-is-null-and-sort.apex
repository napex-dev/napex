// Sb_Rev_Get: Get Records of the first record (getFirstRecordOnly) of Mode rev_getrows, with a filter Note__c IsNull true / false and sorted by Name or by Note__c;
// the flow returns the found record's Id as vOut. Rows: a (no Note), b (Note 'x'), c (Note 'y'), d (Note 'z'). Which record does each Get find?
List<String> out = new List<String>();
List<Sb_Flow__c> rows = new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'a', Mode__c = 'rev_getrows'),
    new Sb_Flow__c(Name = 'b', Mode__c = 'rev_getrows', Note__c = 'x'),
    new Sb_Flow__c(Name = 'c', Mode__c = 'rev_getrows', Note__c = 'y'),
    new Sb_Flow__c(Name = 'd', Mode__c = 'rev_getrows', Note__c = 'z')
};
insert rows;
Map<String, String> names = new Map<String, String>();
for (Sb_Flow__c r : rows) names.put(String.valueOf(r.Id), r.Name);
for (String mode : new String[]{ 'isnull', 'notnull', 'asc', 'desc', 'noteasc', 'notedesc' }) {
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Rev_Get', new Map<String, Object>{ 'vMode' => mode, 'vKey' => 'unused' });
        i.start();
        out.add(mode + ' found ' + names.get((String) i.getVariableValue('vOut')));
    } catch (Exception e) {
        out.add(mode + ' ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
for (String s : out) System.debug(s);
