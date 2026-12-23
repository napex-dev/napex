// Sb_Get_Queried: Get Records with queriedFields (Name; Id, Name and Note__c; Id only), into the automatic output (aone, atwo) or into the variable vGot (vone, vtwo, vid),
// of one record (key a, or missing: no record) or of a collection (acoll, vcoll; key qf finds two records, key qfnone none). The flow reads the Name (and Id) or the Note__c
// of the stored record, or of each record of the collection (each read replaces the last, so the output is the last record's). What does each read give, queried or not, and when no record is found?
List<String> out = new List<String>();
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'a', Mode__c = 'qf', Note__c = 'x'),
    new Sb_Flow__c(Name = 'b', Mode__c = 'qf', Note__c = 'y')
};
Map<String, String> names = new Map<String, String>();
for (Sb_Flow__c r : [SELECT Id, Name FROM Sb_Flow__c WHERE Mode__c = 'qf']) names.put(String.valueOf(r.Id), r.Name);
List<List<String>> runs = new List<List<String>>{
    new String[]{ 'aone', 'a' }, new String[]{ 'aone', 'missing' },
    new String[]{ 'atwo', 'a' },
    new String[]{ 'vone', 'a' }, new String[]{ 'vone', 'missing' },
    new String[]{ 'vtwo', 'a' },
    new String[]{ 'vid', 'a' },
    new String[]{ 'acoll', 'qf' }, new String[]{ 'acoll', 'qfnone' },
    new String[]{ 'vcoll', 'qf' }
};
for (List<String> run : runs) {
    for (String read : new String[]{ 'name', 'note' }) {
        String label = run[0] + ' ' + run[1] + ' ' + read;
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Get_Queried', new Map<String, Object>{ 'vMode' => run[0], 'vKey' => run[1], 'vRead' => read });
            i.start();
            String id = (String) i.getVariableValue('vId');
            out.add(label + ' out ' + i.getVariableValue('vOut') + ' id ' + (id == null ? null : (names.containsKey(id) ? 'row ' + names.get(id) : id)));
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
for (String s : out) System.debug(s);
