// Sb_Rev_Get: Get Records of one record into the variable vPre (an SObject given as input, here the row 'before'), by Name = vKey, with assignNullValuesIfNoRecordsFound
// true (mode nulltrue) and false (nullfalse); the flow then returns vPre's Id as vOut. Does a Get that finds nothing leave the variable as it was, or null?
List<String> out = new List<String>();
Sb_Flow__c found = new Sb_Flow__c(Name = 'found', Mode__c = 'rev_getrows');
Sb_Flow__c before = new Sb_Flow__c(Name = 'before', Mode__c = 'rev_getrows');
insert new List<Sb_Flow__c>{ found, before };
Map<String, String> names = new Map<String, String>{ String.valueOf(found.Id) => 'found', String.valueOf(before.Id) => 'before' };
for (String mode : new String[]{ 'nulltrue', 'nullfalse' }) {
    for (String key : new String[]{ 'found', 'missing' }) {
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Rev_Get', new Map<String, Object>{ 'vMode' => mode, 'vKey' => key, 'vPre' => before });
            i.start();
            out.add(mode + ' ' + key + ' vOut ' + names.get((String) i.getVariableValue('vOut')));
        } catch (Exception e) {
            out.add(mode + ' ' + key + ' ' + e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
for (String s : out) System.debug(s);
