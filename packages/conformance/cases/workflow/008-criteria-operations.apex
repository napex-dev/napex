// What each criteria operation says of a value and of a blank: notEqual, lessThan, lessOrEqual, greaterThan, contains, notContain, equals on text (its case), on a number and on a checkbox. A rule that meets sets Mode__c to C.
void probe(String op, List<Sb_Wf__c> rows) {
    insert rows;
    List<String> out = new List<String>();
    for (Sb_Wf__c r : rows) out.add(r.Amount__c + '|' + r.Note__c + '|' + r.Done__c + ' -> ' + [SELECT Mode__c FROM Sb_Wf__c WHERE Id = :r.Id].Mode__c);
    System.debug(op + ': ' + String.join(out, '; '));
}
String m = 'A';
probe('notEqual 5', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTEQUAL', Mode__c = m, Amount__c = 4), new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTEQUAL', Mode__c = m, Amount__c = 5), new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTEQUAL', Mode__c = m) });
probe('lessThan 5', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSTHAN', Mode__c = m, Amount__c = 4), new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSTHAN', Mode__c = m, Amount__c = 5), new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSTHAN', Mode__c = m) });
probe('lessOrEqual 5', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSOREQUAL', Mode__c = m, Amount__c = 5), new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSOREQUAL', Mode__c = m, Amount__c = 6), new Sb_Wf__c(Name = 'n', Code__c = 'OP_LESSOREQUAL', Mode__c = m) });
probe('greaterThan 5', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_GREATERTHAN', Mode__c = m, Amount__c = 5), new Sb_Wf__c(Name = 'n', Code__c = 'OP_GREATERTHAN', Mode__c = m, Amount__c = 5.01), new Sb_Wf__c(Name = 'n', Code__c = 'OP_GREATERTHAN', Mode__c = m) });
probe('contains ab', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_CONTAINS', Mode__c = m, Note__c = 'xxabxx'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_CONTAINS', Mode__c = m, Note__c = 'xxABxx'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_CONTAINS', Mode__c = m, Note__c = 'a b'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_CONTAINS', Mode__c = m) });
probe('notContain ab', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTCONTAIN', Mode__c = m, Note__c = 'xxabxx'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTCONTAIN', Mode__c = m, Note__c = 'xxAB'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTCONTAIN', Mode__c = m, Note__c = 'zz'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_NOTCONTAIN', Mode__c = m) });
probe('equals Abc', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSTEXT', Mode__c = m, Note__c = 'Abc'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSTEXT', Mode__c = m, Note__c = 'abc'), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSTEXT', Mode__c = m, Note__c = 'Abc '), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSTEXT', Mode__c = m) });
probe('equals number 5', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSNUMBER', Mode__c = m, Amount__c = 5), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSNUMBER', Mode__c = m, Amount__c = 5.01), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSNUMBER', Mode__c = m) });
probe('equals checkbox true', new List<Sb_Wf__c>{ new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSFLAG', Mode__c = m, Done__c = true), new Sb_Wf__c(Name = 'n', Code__c = 'OP_EQUALSFLAG', Mode__c = m, Done__c = false) });
