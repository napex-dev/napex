// Sb_Rev_Bulk (after-save on Sb_Flow__c, Mode rev_bulkfail): Create Records of a Sb_Flow__c whose Mode__c is the row's Note__c, no fault connector. A Note over
// forty characters fails that interview's Create (STRING_TOO_LONG). Three rows save together: the first and third make a row, the second cannot.
// Which rows does the flow's failure take down: only the second, or all of them?
List<String> out = new List<String>();
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
String tooLong = 'this note is much longer than the forty characters of Mode';
List<Sb_Flow__c> rows = new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'b1', Mode__c = 'rev_bulkfail', Note__c = 'ok1'),
    new Sb_Flow__c(Name = 'b2', Mode__c = 'rev_bulkfail', Note__c = tooLong),
    new Sb_Flow__c(Name = 'b3', Mode__c = 'rev_bulkfail', Note__c = 'ok3')
};
// Partial save: which rows are saved, which fail, and with what.
List<Database.SaveResult> res = Database.insert(rows, false);
for (Integer i = 0; i < res.size(); i++) {
    out.add('A row ' + i + ' success ' + res[i].isSuccess());
    for (Database.Error e : res[i].getErrors()) out.add('A row ' + i + ' error ' + e.getStatusCode() + ' ' + e.getMessage().replaceAll(idPat, 'Error ID: X'));
}
out.add('B made ok1 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 'ok1'] + ', ok3 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Mode__c = 'ok3']);
out.add('C rows b1 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'b1' AND Mode__c = 'rev_bulkfail'] + ', b2 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'b2' AND Mode__c = 'rev_bulkfail'] + ', b3 ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'b3' AND Mode__c = 'rev_bulkfail']);
delete [SELECT Id FROM Sb_Flow__c];
// All or none.
try {
    insert new List<Sb_Flow__c>{
        new Sb_Flow__c(Name = 'c1', Mode__c = 'rev_bulkfail', Note__c = 'ok1'),
        new Sb_Flow__c(Name = 'c2', Mode__c = 'rev_bulkfail', Note__c = tooLong),
        new Sb_Flow__c(Name = 'c3', Mode__c = 'rev_bulkfail', Note__c = 'ok3')
    };
    out.add('D no exception');
} catch (DmlException e) {
    out.add('D ' + e.getNumDml() + ' failed, first index ' + e.getDmlIndex(0));
    for (Integer i = 0; i < e.getNumDml(); i++) out.add('D row ' + e.getDmlIndex(i) + ' ' + e.getDmlStatusCode(i));
}
out.add('E rows ' + [SELECT COUNT() FROM Sb_Flow__c]);
for (String s : out) System.debug(s);
