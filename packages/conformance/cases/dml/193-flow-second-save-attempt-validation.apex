// A partial-success insert whose middle row fails the validation rule Bad_Mode: the other two are saved by a second attempt.
// What do the after-save flows (a Task per row) and the triggers do across the two attempts?
List<String> out = new List<String>();
List<Database.SaveResult> res = Database.insert(new List<Sb_Rec__c>{
    new Sb_Rec__c(Name = 'one', Mode__c = 'other', Note__c = 'n1'),
    new Sb_Rec__c(Name = 'two', Mode__c = 'bad', Note__c = 'n2'),
    new Sb_Rec__c(Name = 'three', Mode__c = 'other', Note__c = 'n3')
}, false);
for (Database.SaveResult s : res) out.add('A ' + s.isSuccess() + ' ' + s.getErrors());
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'a:%' OR Subject LIKE 'c:%' ORDER BY Subject]) subjects.add(t.Subject);
out.add('C tasks ' + subjects);
for (String s : Dml_RecTrace.log) out.add('D ' + s);
for (String s : out) System.debug(s);
