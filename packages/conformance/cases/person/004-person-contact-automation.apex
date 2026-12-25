// variant: person-accounts
// Which of the Contact's record-triggered flows and workflow rules run on the person contact an Account insert creates (the Contact flows and rule also take the LastName sbg004).
Account p = new Account(LastName = 'sbg004');
insert p;
Contact c = [SELECT LastName, Description, AssistantName FROM Contact WHERE AccountId = :p.Id];
System.debug('contact ' + c.LastName);
System.debug('before flow: description ' + c.Description);
System.debug('workflow: assistant ' + c.AssistantName);
System.debug('after flow: tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'Sbg after sbg004']);
