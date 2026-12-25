// Field history outside a test (Sb_Hist__c): Field, DataType and the values of each field type, from a value set, changed and emptied.
insert new Sb_Hist__c(Name = 'sbs88 first');
insert new Sb_Hist__c(Name = 'sbs88 second');
insert new Sb_Hist__c(Name = 'sbs88', Money__c = 10, Rate__c = 5);
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88'];
r.Name = 'sbs88 renamed';
r.Check__c = true;
r.Date__c = Date.newInstance(2024, 3, 5);
r.When__c = Datetime.newInstanceGmt(2024, 3, 5, 13, 14, 15);
r.Money__c = 12.5;
r.Rate__c = 7;
r.Mail__c = 'a@example.com';
r.Phone__c = '12345678';
r.Link__c = 'example.com';
r.Area__c = 'area';
r.Long__c = 'long';
r.Pick__c = 'One';
r.Multi__c = 'One;Two';
r.Self__c = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88 first'].Id;
update r;
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88 renamed'];
r.Check__c = false;
r.Date__c = null;
r.Self__c = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88 second'].Id;
update r;
// next transaction
Sb_Hist__c r = [SELECT Id FROM Sb_Hist__c WHERE Name = 'sbs88 renamed'];
r.Self__c = null;
update r;
// next transaction
Map<String, String> names = new Map<String, String>();
for (Sb_Hist__c h : [SELECT Name FROM Sb_Hist__c]) {
    names.put(h.Id, h.Name);
}
List<String> out = new List<String>();
for (Sb_Hist__History h : [SELECT Field, DataType, OldValue, NewValue FROM Sb_Hist__History WHERE Parent.Name = 'sbs88 renamed']) {
    if (h.DataType == 'EntityId') {
        String was = names.get((String) h.OldValue);
        String now = names.get((String) h.NewValue);
        out.add(h.Field + ' | ' + h.DataType + ' | ' + was + ' | ' + now);
    } else {
        out.add(h.Field + ' | ' + h.DataType + ' | ' + h.OldValue + ' | ' + h.NewValue);
    }
    if (h.DataType == 'DateOnly' || h.DataType == 'DateTime') {
        out.add(h.Field + ' valueOf | ' + String.valueOf(h.OldValue) + ' | ' + String.valueOf(h.NewValue) + ' | ' + String.valueOf(h.get('NewValue')));
    }
}
out.sort();
for (String line : out) {
    System.debug(line);
}
