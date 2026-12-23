// $Label.<name> in a flow: a direct reference, a text template merge field and a formula. Sb_Flow_Label (Mode__c 'label') makes a Task whose Subject is $Label.Sb_Hello and whose Description is a text template over $Label.Sb_Hello, $Label.Sb_Format (which keeps its {0} {1}) and a formula over $Label.Sb_Hello.
insert new Sb_Flow__c(Name = 'lbl', Mode__c = 'label');
List<Task> tasks = [SELECT Subject, Description FROM Task];
System.debug('count ' + tasks.size());
for (Task t : tasks) {
    System.debug('subject ' + t.Subject);
    System.debug('description ' + t.Description);
}
