// The after-insert trigger of Sb_Flowed__c raises Level__c of the row being inserted, which has an after-save flow on update
// only: does that flow run, and when? 'Sbu undone' first makes an update after a savepoint and rolls it back.
for (String name : new List<String>{ 'Sbu plain', 'Sbu undone' }) {
    insert new Sb_Flowed__c(Name = name, Active__c = true, Level__c = 0);
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE :('flow:' + name + ':%') ORDER BY Subject]) System.debug(t.Subject);
}
