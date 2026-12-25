// Entry conditions with >=, < and <= on a number that is below, at, above the bound or null.
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'none', Mode__c = 'cmp'),
    new Sb_Flow__c(Name = 'one', Mode__c = 'cmp', Score__c = 1, Note__c = ''),
    new Sb_Flow__c(Name = 'two', Mode__c = 'cmp', Score__c = 2, Note__c = 'x'),
    new Sb_Flow__c(Name = 'three', Mode__c = 'cmp', Score__c = 3, Note__c = ' ')
};
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task]) subjects.add(t.Subject);
subjects.sort();
for (String s : subjects) System.debug(s);
