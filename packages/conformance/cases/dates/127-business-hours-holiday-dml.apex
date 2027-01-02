// A Holiday inserted, changed or deleted in the same transaction, and what Apex may do with BusinessHours and Holiday.
Id plain = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Plain'].Id;
Id day = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Day'].Id;
Id dflt = [SELECT Id FROM BusinessHours WHERE IsDefault = true].Id;
void show(String label) {
    System.debug(label + ' plain ' + BusinessHours.isWithin(plain, Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0)) + ' default ' + BusinessHours.isWithin(dflt, Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0)) + ' day 06-04 ' + BusinessHours.isWithin(day, Datetime.newInstanceGmt(2025, 6, 4, 10, 0, 0)) + ' 06-05 ' + BusinessHours.isWithin(day, Datetime.newInstanceGmt(2025, 6, 5, 10, 0, 0)) + ' 06-10 ' + BusinessHours.isWithin(day, Datetime.newInstanceGmt(2025, 6, 10, 11, 0, 0)));
}
for (SObjectType type : new List<SObjectType>{ BusinessHours.SObjectType, Holiday.SObjectType }) {
    Schema.DescribeSObjectResult r = type.getDescribe();
    System.debug(r.getName() + ' ' + r.getKeyPrefix() + ' create ' + r.isCreateable() + ' update ' + r.isUpdateable() + ' delete ' + r.isDeletable() + ' query ' + r.isQueryable() + ' custom ' + r.isCustom());
}
for (Holiday o : [SELECT Name, ActivityDate, IsAllDay, IsRecurrence, StartTimeInMinutes, EndTimeInMinutes FROM Holiday WHERE Name LIKE 'Sb %' AND IsRecurrence = false ORDER BY Name]) System.debug('row ' + o.Name + ' ' + o.ActivityDate + ' allday ' + o.IsAllDay + ' min ' + o.StartTimeInMinutes + ' ' + o.EndTimeInMinutes);
System.debug('unlinked and linked ' + [SELECT COUNT() FROM Holiday WHERE Name LIKE 'Sb %']);
Savepoint sp = Database.setSavepoint();
show('before');
try {
    insert new Holiday(Name = 'Sb Dml', ActivityDate = Date.newInstance(2025, 6, 4));
    show('inserted');
} catch (Exception e) { System.debug('insert ' + e.getTypeName() + ': ' + e.getMessage()); }
Holiday full = [SELECT Id, ActivityDate FROM Holiday WHERE Name = 'Sb Full'];
try {
    update new Holiday(Id = full.Id, ActivityDate = Date.newInstance(2025, 6, 4));
    show('moved');
} catch (Exception e) { System.debug('update ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    delete full;
    show('deleted');
} catch (Exception e) { System.debug('delete ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>'));
    Matcher href = Pattern.compile('href=/([a-zA-Z0-9]+)').matcher(e.getMessage());
    if (href.find()) System.debug('href id length ' + href.group(1).length() + ' own ' + href.group(1).equals(String.valueOf(full.Id).left(href.group(1).length())));
}
Database.rollback(sp);
show('rolled back');
try {
    insert (SObject) Type.forName('BusinessHours').newInstance();
} catch (Exception e) { System.debug('new row ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    SObject s = BusinessHours.SObjectType.newSObject();
    s.put('Name', 'Sb Dml');
    insert s;
} catch (Exception e) { System.debug('insert hours ' + e.getTypeName() + ': ' + e.getMessage()); }
