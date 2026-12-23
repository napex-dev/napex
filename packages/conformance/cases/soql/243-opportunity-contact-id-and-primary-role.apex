// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for Opportunity.ContactId and its primary OpportunityContactRole.
// Opportunity.ContactId against the primary OpportunityContactRole: set at insert, and after roles are added, changed and deleted.
Account acc = new Account(Name = 'Sb_ocr acc');
insert acc;
List<Contact> cons = new List<Contact>{ new Contact(LastName = 'Sb_ocr a', AccountId = acc.Id), new Contact(LastName = 'Sb_ocr b', AccountId = acc.Id) };
insert cons;
Map<Id, String> names = new Map<Id, String>{ cons[0].Id => 'a', cons[1].Id => 'b' };
Opportunity plain = new Opportunity(Name = 'Sb_ocr plain', StageName = 'Closed Won', CloseDate = Date.newInstance(2031, 1, 1), AccountId = acc.Id);
Opportunity given = new Opportunity(Name = 'Sb_ocr given', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), ContactId = cons[0].Id);
insert new List<Opportunity>{ plain, given };
void show(String title, Opportunity o) {
    Opportunity now = [SELECT ContactId FROM Opportunity WHERE Id = :o.Id];
    List<String> roles = new List<String>();
    for (OpportunityContactRole r : [SELECT ContactId, IsPrimary, Role FROM OpportunityContactRole WHERE OpportunityId = :o.Id ORDER BY ContactId]) {
        roles.add(names.get(r.ContactId) + ':' + r.IsPrimary + ':' + r.Role);
    }
    System.debug(title + ' contact=' + names.get(now.ContactId) + ' roles=' + roles);
}
show('plain', plain);
show('given', given);
OpportunityContactRole second = new OpportunityContactRole(OpportunityId = plain.Id, ContactId = cons[1].Id);
insert second;
show('non primary', plain);
second.IsPrimary = true;
update second;
show('made primary', plain);
System.debug([SELECT COUNT() FROM Opportunity WHERE ContactId = :cons[1].Id]);
for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) y FROM Opportunity WHERE IsWon = true AND ContactId = :cons[1].Id GROUP BY CALENDAR_YEAR(CloseDate)]) System.debug('year ' + r.get('y'));
second.IsPrimary = false;
update second;
show('unprimary', plain);
second.IsPrimary = true;
update second;
delete second;
show('deleted', plain);
OpportunityContactRole first = new OpportunityContactRole(OpportunityId = plain.Id, ContactId = cons[0].Id, IsPrimary = true);
insert first;
show('inserted primary', plain);
OpportunityContactRole other = new OpportunityContactRole(OpportunityId = plain.Id, ContactId = cons[1].Id, IsPrimary = true);
insert other;
show('second primary', plain);
try {
    update new Opportunity(Id = given.Id, ContactId = cons[1].Id);
    show('update ContactId', given);
} catch (Exception e) { System.debug(e.getMessage()); }
Opportunity bare = new Opportunity(Name = 'Sb_ocr bare', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), AccountId = acc.Id);
insert bare;
try {
    update new Opportunity(Id = bare.Id, ContactId = cons[1].Id);
    show('set ContactId later', bare);
} catch (Exception e) { System.debug(e.getMessage()); }
delete [SELECT Id FROM OpportunityContactRole WHERE OpportunityId = :given.Id];
show('roles deleted', given);
// Several primary roles saved by one DML.
Opportunity twice = new Opportunity(Name = 'Sb_ocr twice', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), AccountId = acc.Id);
insert twice;
List<OpportunityContactRole> both = new List<OpportunityContactRole>{
    new OpportunityContactRole(OpportunityId = twice.Id, ContactId = cons[1].Id, IsPrimary = true),
    new OpportunityContactRole(OpportunityId = twice.Id, ContactId = cons[0].Id, IsPrimary = true)
};
insert both;
show('two primary in one insert', twice);
update both;
show('both updated unchanged', twice);
delete both[0];
show('one of the two deleted', twice);
Opportunity pair = new Opportunity(Name = 'Sb_ocr pair', StageName = 'Prospecting', CloseDate = Date.newInstance(2031, 1, 1), AccountId = acc.Id);
insert pair;
List<OpportunityContactRole> plainPair = new List<OpportunityContactRole>{
    new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[0].Id),
    new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[1].Id)
};
insert plainPair;
plainPair[0].IsPrimary = true;
plainPair[1].IsPrimary = true;
update plainPair;
show('two made primary in one update', pair);
OpportunityContactRole third = new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[1].Id, IsPrimary = true);
insert third;
show('a third primary later', pair);
delete third;
show('one of two primaries of a contact deleted', pair);
List<OpportunityContactRole> same = new List<OpportunityContactRole>{
    new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[1].Id, IsPrimary = true),
    new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[1].Id, IsPrimary = true)
};
insert same;
show('two primaries of a contact', pair);
same[1].IsPrimary = false;
update same[1];
show('one of them made non primary', pair);
insert new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[0].Id, IsPrimary = true);
show('the other contact made primary', pair);
insert new OpportunityContactRole(OpportunityId = pair.Id, ContactId = cons[0].Id);
show('a non primary role of the primary contact', pair);
