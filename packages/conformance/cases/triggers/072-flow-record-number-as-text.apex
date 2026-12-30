// How a record-triggered flow's Starts With and Ends With write a scale-2 field of $Record: the field, a formula on it, a variable assigned it, and the field passed to a subflow.
// Sb_Pb_Num compares the record's Name with its Num__c and makes a Task cond:num:<Name> / <tags> / sub <tags of Sb_Op_Typed>.
Map<Decimal, List<String>> names = new Map<Decimal, List<String>>{
    1.5 => new List<String>{ '1.5', '1.50' },
    5 => new List<String>{ '5', '5.0', '5.00' },
    0 => new List<String>{ '0', '0.0', '0.00' },
    -0.5 => new List<String>{ '-0.5', '-0.50', '-.5' },
    100 => new List<String>{ '100', '100.00', '1E+2' },
    10000000 => new List<String>{ '10000000', '10000000.00', '1.0E7', '1E+7' },
    12.34 => new List<String>{ '12.34' }
};
List<Sb_Cond__c> rows = new List<Sb_Cond__c>();
for (Decimal value : names.keySet()) {
    for (String name : names.get(value)) rows.add(new Sb_Cond__c(Name = name, Tag__c = 'num', Num__c = value));
}
rows.add(new Sb_Cond__c(Name = 'none', Tag__c = 'num'));
insert rows;
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'cond:num:%' ORDER BY Subject]) System.debug(t.Subject);
