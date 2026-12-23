List<String> out = new List<String>();
List<Sb_Flow__c> rows = new List<Sb_Flow__c>{
  new Sb_Flow__c(Name = 'nulls', Mode__c = 'formula'),
  new Sb_Flow__c(Name = 'empty', Mode__c = 'formula', Note__c = '', Score__c = 0),
  new Sb_Flow__c(Name = 'half', Mode__c = 'formula', Note__c = '', Score__c = 2.5),
  new Sb_Flow__c(Name = 'full', Mode__c = 'formula', Note__c = 'abc', Score__c = 5)
};
for (Sb_Flow__c r : rows) {
  insert r;
}
for (Task t : [SELECT Subject, Description FROM Task]) out.add('A ' + t.Subject + ' | ' + t.Description);
out.sort();
for (String s : out) System.debug(s);
