// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for Campaign and CampaignMember: a Campaign's member statuses, and the Status and HasResponded of its members.
Campaign cam = new Campaign(Name = 'Sb Campaign');
insert cam;
for (CampaignMemberStatus s : [SELECT Label, IsDefault, HasResponded, SortOrder FROM CampaignMemberStatus WHERE CampaignId = :cam.Id ORDER BY SortOrder]) {
    System.debug('made ' + s.Label + ' default ' + s.IsDefault + ' responded ' + s.HasResponded + ' order ' + s.SortOrder);
}
insert new List<CampaignMemberStatus>{
    new CampaignMemberStatus(CampaignId = cam.Id, Label = 'No Thanks', HasResponded = false, SortOrder = 5),
    new CampaignMemberStatus(CampaignId = cam.Id, Label = 'Came', HasResponded = true, SortOrder = 6)
};
List<Contact> people = new List<Contact>();
for (Integer i = 0; i < 5; i++) people.add(new Contact(LastName = 'member' + i));
insert people;
List<CampaignMember> members = new List<CampaignMember>{
    new CampaignMember(CampaignId = cam.Id, ContactId = people[0].Id),
    new CampaignMember(CampaignId = cam.Id, ContactId = people[1].Id, Status = 'Came'),
    new CampaignMember(CampaignId = cam.Id, ContactId = people[2].Id, Status = 'responded'),
    new CampaignMember(CampaignId = cam.Id, ContactId = people[3].Id, Status = 'No Thanks')
};
insert members;
System.debug('in memory ' + members[1].Status + ' ' + members[1].HasResponded);
for (CampaignMember m : [SELECT Status, HasResponded, Contact.LastName FROM CampaignMember WHERE CampaignId = :cam.Id ORDER BY Contact.LastName]) {
    System.debug(m.Contact.LastName + ' ' + m.Status + ' ' + m.HasResponded);
}
members[0].Status = 'Came';
members[1].Status = 'No Thanks';
update new List<CampaignMember>{ members[0], members[1] };
for (CampaignMember m : [SELECT Status, HasResponded FROM CampaignMember WHERE Id IN (:members[0].Id, :members[1].Id) ORDER BY Status]) {
    System.debug('updated ' + m.Status + ' ' + m.HasResponded);
}
try {
    insert new CampaignMember(CampaignId = cam.Id, ContactId = people[4].Id, Status = 'Unknown');
    CampaignMember m = [SELECT Status, HasResponded FROM CampaignMember WHERE ContactId = :people[4].Id];
    System.debug('unknown saved ' + m.Status + ' ' + m.HasResponded);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    insert new CampaignMember(CampaignId = cam.Id, ContactId = people[0].Id);
    System.debug('second membership saved, members ' + [SELECT COUNT() FROM CampaignMember WHERE CampaignId = :cam.Id]);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage().replaceAll('id [a-zA-Z0-9]{15,18}', 'id <id>'));
}
