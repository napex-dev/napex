// The parent's audit dates after a child's change moved a roll-up, and after one that did not.
Dml_RollTrace.mute = true;
Sb_RollTop__c top = new Sb_RollTop__c(Name = 'T');
insert top;
Sb_Roll__c roll = new Sb_Roll__c(Name = 'R', Top__c = top.Id);
insert roll;
Sb_RollKid__c kid = new Sb_RollKid__c(Roll__c = roll.Id, Amount__c = 1);
insert kid;
Sb_Roll__c before = [SELECT LastModifiedDate, SystemModstamp FROM Sb_Roll__c WHERE Id = :roll.Id];
Sb_RollTop__c topBefore = [SELECT LastModifiedDate, SystemModstamp FROM Sb_RollTop__c WHERE Id = :top.Id];
// The dates have whole seconds: wait until the clock has passed the next one.
Long until = System.now().getTime() + 1200;
while (System.now().getTime() < until) {}
kid.Label__c = 'no roll-up moves';
update kid;
Sb_Roll__c same = [SELECT LastModifiedDate, SystemModstamp FROM Sb_Roll__c WHERE Id = :roll.Id];
System.debug('label only: modified moved ' + (same.LastModifiedDate > before.LastModifiedDate) + ' modstamp moved ' + (same.SystemModstamp > before.SystemModstamp));
kid.Amount__c = 2;
update kid;
Sb_Roll__c moved = [SELECT CreatedDate, LastModifiedDate, SystemModstamp, LastModifiedById FROM Sb_Roll__c WHERE Id = :roll.Id];
Sb_RollTop__c topMoved = [SELECT LastModifiedDate, SystemModstamp FROM Sb_RollTop__c WHERE Id = :top.Id];
System.debug('amount: modified moved ' + (moved.LastModifiedDate > before.LastModifiedDate) + ' modstamp moved ' + (moved.SystemModstamp > before.SystemModstamp) + ' created moved ' + (moved.CreatedDate > before.LastModifiedDate));
System.debug('amount: top modified moved ' + (topMoved.LastModifiedDate > topBefore.LastModifiedDate) + ' top modstamp moved ' + (topMoved.SystemModstamp > topBefore.SystemModstamp));
System.debug('modified by the running user ' + (moved.LastModifiedById == UserInfo.getUserId()));
