// Sb_Bare_Formula (after-save on Sb_Changed__c, only when Other__c is 'bare'): a Task whose Subject is a flow formula that writes $Record without merge braces,
// "bare:" & $Record.Name & ":" & TEXT($Record.Pick__c). What are the Tasks' subjects, on an insert, and on an update that changes the name?
insert new Sb_Changed__c(Name = 'one', Other__c = 'bare', Pick__c = 'Go');
insert new Sb_Changed__c(Name = 'two', Other__c = 'other', Pick__c = 'Go');
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'bare:%' ORDER BY Subject]) subjects.add(t.Subject);
System.debug('A insert ' + subjects);
Sb_Changed__c one = [SELECT Id FROM Sb_Changed__c WHERE Name = 'one'];
update new Sb_Changed__c(Id = one.Id, Name = 'uno', Pick__c = '3. Done');
subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'bare:%' ORDER BY Subject]) subjects.add(t.Subject);
System.debug('B update ' + subjects);
delete [SELECT Id FROM Task];
