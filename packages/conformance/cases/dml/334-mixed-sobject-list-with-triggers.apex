// One DML statement over a list of several SObject types, two of them with triggers (dlrs updates Accounts and Opportunities in one list): the order the triggers run in, and the results.
void show(String title) {
    System.debug('--- ' + title);
    for (String s : Dml_RecTrace.all) System.debug(s);
    Dml_RecTrace.all.clear();
}

List<SObject> interleaved = new List<SObject>{
    new Sb_Rec__c(Name = 'r1', Mode__c = 'x'),
    new Sb_Alert__c(Name = 'a1', Code__c = 'c1'),
    new Sb_Rec__c(Name = 'r2', Mode__c = 'x'),
    new Sb_Alert__c(Name = 'a2', Code__c = 'c2')
};
insert interleaved;
show('insert r a r a');
System.debug('ids set ' + (interleaved[0].Id != null) + ' ' + (interleaved[1].Id != null) + ' ' + (interleaved[2].Id != null) + ' ' + (interleaved[3].Id != null));
System.debug('id order ' + (interleaved[0].Id.getSObjectType() == Sb_Rec__c.SObjectType) + ' ' + (interleaved[1].Id.getSObjectType() == Sb_Alert__c.SObjectType));

for (SObject s : interleaved) s.put('Name', s.get('Name') + 'u');
update interleaved;
show('update r a r a');

List<SObject> reversed = new List<SObject>{
    new Sb_Alert__c(Name = 'a3', Code__c = 'c3'),
    new Sb_Rec__c(Name = 'r3', Mode__c = 'x'),
    new Sb_Rec__c(Name = 'r4', Mode__c = 'x')
};
insert reversed;
show('insert a r r');

List<SObject> withQuiet = new List<SObject>{
    new Sb_Rec__c(Name = 'r5', Mode__c = 'x'),
    new Sb_Quiet__c(Name = 'q1'),
    new Sb_Rec__c(Name = 'r6', Mode__c = 'x')
};
insert withQuiet;
show('insert r quiet r');

List<SObject> partial = new List<SObject>{
    new Sb_Rec__c(Name = 'r7', Mode__c = 'x'),
    new Sb_Alert__c(Name = 'a4', Code__c = 'c4'),
    new Sb_Rec__c(Name = 'r8', Mode__c = 'afterbad')
};
List<Database.SaveResult> results = Database.insert(partial, false);
show('partial insert r a r(bad)');
for (Database.SaveResult r : results) System.debug('result ' + r.isSuccess());
try {
    insert new List<SObject>{ new Sb_Alert__c(Name = 'a5', Code__c = 'c5'), new Sb_Rec__c(Name = 'r9', Mode__c = 'afterbad') };
} catch (DmlException e) {
    System.debug('all or none: ' + e.getMessage());
}
show('all or none a r(bad)');
System.debug('rows ' + [SELECT COUNT() FROM Sb_Alert__c WHERE Name IN ('a5', 'a4')] + ' ' + [SELECT COUNT() FROM Sb_Rec__c WHERE Name IN ('r9', 'r8', 'r7')]);

// More than ten runs of one type in a list.
for (Integer chunks : new List<Integer>{ 10, 11 }) {
    List<SObject> many = new List<SObject>();
    for (Integer i = 0; i < chunks; i++) {
        many.add(Math.mod(i, 2) == 0 ? (SObject) new Sb_Quiet__c(Name = 'm' + chunks + '_' + i) : (SObject) new Sb_Alert__c(Name = 'm' + chunks + '_' + i, Code__c = 'x' + chunks + '_' + i));
    }
    try {
        insert many;
        System.debug(chunks + ' chunks saved ' + [SELECT COUNT() FROM Sb_Quiet__c WHERE Name LIKE :('m' + chunks + '_%')]);
    } catch (Exception e) {
        System.debug(chunks + ' chunks: ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
