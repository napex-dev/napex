// The second attempt of a partial-success insert, where a surviving row's flow updates its own record.
List<String> out = new List<String>();
List<Database.SaveResult> res = Database.insert(new List<Sb_Rec__c>{
    new Sb_Rec__c(Name = 'one', Mode__c = 'self', Note__c = 'n1'),
    new Sb_Rec__c(Name = 'two', Mode__c = 'bad', Note__c = 'n2'),
    new Sb_Rec__c(Name = 'three', Mode__c = 'other', Note__c = 'n3')
}, false);
for (Database.SaveResult s : res) out.add('A ' + s.isSuccess() + ' ' + s.getErrors());
List<String> rows = new List<String>();
for (Sb_Rec__c r : [SELECT Name, Mode__c, Note__c FROM Sb_Rec__c ORDER BY Name]) rows.add(r.Name + '/' + r.Mode__c + '/' + r.Note__c);
out.add('B rows ' + rows);
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
