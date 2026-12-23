// The duplicate and matching rules a new org lists as records, and the DuplicateRecordSet and DuplicateRecordItem rows Apex makes against one.
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
List<String> standardRules = new List<String>{ 'Standard_Account_Duplicate_Rule', 'Standard_Contact_Duplicate_Rule', 'Standard_Lead_Duplicate_Rule', 'Standard_Rule_for_Leads_with_Duplicate_Contacts', 'Standard_Rule_for_Contacts_with_Duplicate_Leads' };
for (DuplicateRule r : [SELECT SobjectType, DeveloperName, MasterLabel, IsActive, NamespacePrefix, Language, SobjectSubtype FROM DuplicateRule WHERE DeveloperName IN :standardRules ORDER BY DeveloperName]) {
    System.debug('rule ' + r.DeveloperName + ' | ' + r.SobjectType + ' | ' + r.MasterLabel + ' | ' + r.IsActive + ' | ' + r.NamespacePrefix + ' | ' + r.Language + ' | ' + r.SobjectSubtype);
}
DuplicateRule first = [SELECT Id, DeveloperName FROM DuplicateRule WHERE SobjectType = 'Contact' AND DeveloperName IN :standardRules LIMIT 1];
System.debug('first contact rule ' + first.DeveloperName + ' ' + String.valueOf(first.Id).left(3));
for (MatchingRule m : [SELECT SobjectType, DeveloperName, MasterLabel, RuleStatus, NamespacePrefix, Language, SobjectSubtype, BooleanFilter, MatchEngine, Description FROM MatchingRule WHERE DeveloperName LIKE 'Standard%' ORDER BY DeveloperName]) {
    System.debug('match ' + m.DeveloperName + ' | ' + m.SobjectType + ' | ' + m.MasterLabel + ' | ' + m.RuleStatus + ' | ' + m.NamespacePrefix + ' | ' + m.Language + ' | ' + m.SobjectSubtype + ' | ' + m.BooleanFilter + ' | ' + m.MatchEngine + ' | ' + m.Description);
}

Contact one = new Contact(LastName = 'Sbdrs One');
Contact two = new Contact(LastName = 'Sbdrs Two');
insert new List<Contact>{ one, two };
Lead lead = new Lead(LastName = 'Sbdrs Lead', Company = 'Sbdrs Co');
insert lead;
DuplicateRecordSet grouped = new DuplicateRecordSet(DuplicateRuleId = first.Id);
insert grouped;
System.debug('set ' + String.valueOf(grouped.Id).left(3));
grouped = [SELECT Name, RecordCount, DuplicateRule.DeveloperName, DuplicateRule.SobjectType FROM DuplicateRecordSet WHERE Id = :grouped.Id];
System.debug('set name shape ' + grouped.Name.replaceAll('\\d', '9') + ' count ' + grouped.RecordCount + ' rule ' + grouped.DuplicateRule.DeveloperName + ' ' + grouped.DuplicateRule.SobjectType);
List<DuplicateRecordItem> items = new List<DuplicateRecordItem>{
    new DuplicateRecordItem(DuplicateRecordSetId = grouped.Id, RecordId = one.Id),
    new DuplicateRecordItem(DuplicateRecordSetId = grouped.Id, RecordId = two.Id),
    new DuplicateRecordItem(DuplicateRecordSetId = grouped.Id, RecordId = lead.Id)
};
insert items;
System.debug('item ' + String.valueOf(items[0].Id).left(3) + ' name shape ' + [SELECT Name FROM DuplicateRecordItem WHERE Id = :items[0].Id].Name.replaceAll('\\d', '9'));
for (DuplicateRecordSet s : [SELECT RecordCount, (SELECT RecordId, Record.Type, Record.Name FROM DuplicateRecordItems ORDER BY Record.Name) FROM DuplicateRecordSet WHERE Id = :grouped.Id]) {
    System.debug('count ' + s.RecordCount + ' items ' + s.DuplicateRecordItems.size());
    for (DuplicateRecordItem i : s.DuplicateRecordItems) System.debug('has ' + i.Record.Type + ' ' + i.Record.Name);
}
for (AggregateResult a : [SELECT DuplicateRecordSetId s, COUNT(Id) n, DuplicateRecordSet.RecordCount c FROM DuplicateRecordItem WHERE Record.Type = 'Contact' AND DuplicateRecordSetId = :grouped.Id GROUP BY DuplicateRecordSetId, DuplicateRecordSet.RecordCount]) {
    System.debug('grouped contacts ' + a.get('n') + ' of ' + a.get('c') + ' ' + (a.get('s') == grouped.Id));
}
for (DuplicateRecordItem i : [SELECT Name,DuplicateRecordSet.DuplicateRule.SobjectType, RecordId FROM DuplicateRecordItem WHERE RecordId = :one.Id]) {
    System.debug('by record ' + i.DuplicateRecordSet.DuplicateRule.SobjectType + ' named ' + (i.Name != null));
}

List<SObject> bad = new List<SObject>{
    new DuplicateRecordSet(),
    new DuplicateRecordItem(RecordId = one.Id),
    new DuplicateRecordItem(DuplicateRecordSetId = grouped.Id),
    new DuplicateRecordItem(DuplicateRecordSetId = grouped.Id, RecordId = one.Id)
};
for (SObject s : bad) {
    Database.SaveResult r = Database.insert(s, false);
    System.debug(String.valueOf(s.getSObjectType()) + ' ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
}
System.debug('count after a second item of a record ' + [SELECT RecordCount FROM DuplicateRecordSet WHERE Id = :grouped.Id].RecordCount);
delete lead;
System.debug('after deleting the lead count ' + [SELECT RecordCount FROM DuplicateRecordSet WHERE Id = :grouped.Id].RecordCount + ' items ' + [SELECT COUNT() FROM DuplicateRecordItem WHERE DuplicateRecordSetId = :grouped.Id]);
delete items[1];
System.debug('after deleting an item count ' + [SELECT RecordCount FROM DuplicateRecordSet WHERE Id = :grouped.Id].RecordCount);
delete grouped;
System.debug('after deleting the set items ' + [SELECT COUNT() FROM DuplicateRecordItem WHERE DuplicateRecordSetId = :grouped.Id]);
