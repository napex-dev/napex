// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for Holiday: what an insert, an update and a delete carry and count, what a refused row leaves behind, and the order of the Holiday rules against the other refusals. Rolled back.
Id me = UserInfo.getUserId();
delete [SELECT Id FROM Holiday WHERE Name LIKE 'Ord Hol%'];
Savepoint sp = Database.setSavepoint();
Integer s0;
Integer r0;
void mark() {
    s0 = Limits.getDmlStatements();
    r0 = Limits.getDmlRows();
}
String counted() {
    return 'statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0);
}
Holiday make(String name, Integer startMinute, Integer endMinute) {
    Holiday h = new Holiday(Name = name, ActivityDate = Date.newInstance(2025, 7, 1));
    if (startMinute != null) {
        h.IsAllDay = false;
        h.StartTimeInMinutes = startMinute;
        h.EndTimeInMinutes = endMinute;
    }
    return h;
}
String errorsOf(List<Database.Error> errors) {
    List<String> texts = new List<String>();
    for (Database.Error e : errors) texts.add(e.getStatusCode() + ' | ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>') + ' | ' + e.getFields());
    return String.join(texts, ' ;; ');
}
String outcome(Database.SaveResult r) {
    return r.isSuccess() ? 'saved' : errorsOf(r.getErrors());
}
String memory(SObject record) {
    List<String> names = new List<String>(record.getPopulatedFieldsAsMap().keySet());
    names.sort();
    return String.join(names, ',');
}
Integer rowsMade() {
    return [SELECT COUNT() FROM Holiday WHERE Name LIKE 'Ord Hol%'];
}

mark();
Holiday a = make('Ord Hol A', null, null);
insert a;
System.debug('insert ' + counted() + ', memory ' + memory(a));
Holiday ar = [SELECT CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, SystemModstamp, IsAllDay FROM Holiday WHERE Id = :a.Id];
System.debug('insert row created by me ' + (ar.CreatedById == me) + ', modified by me ' + (ar.LastModifiedById == me) + ', created set ' + (ar.CreatedDate != null) + ', created=modified ' + (ar.CreatedDate == ar.LastModifiedDate) + ', modstamp=modified ' + (ar.SystemModstamp == ar.LastModifiedDate) + ', allday ' + ar.IsAllDay);
mark();
a.Name = 'Ord Hol A2';
update a;
System.debug('update ' + counted() + ', memory ' + memory(a));
Holiday au = [SELECT Name, CreatedDate, LastModifiedById, LastModifiedDate, SystemModstamp FROM Holiday WHERE Id = :a.Id];
System.debug('update row name ' + au.Name + ', created kept ' + (au.CreatedDate == ar.CreatedDate) + ', modified by me ' + (au.LastModifiedById == me) + ', modified not before ' + (au.LastModifiedDate >= ar.LastModifiedDate) + ', modstamp=modified ' + (au.SystemModstamp == au.LastModifiedDate));

mark();
Holiday bad = make('Ord Hol Bad', 600, 500);
try {
    insert bad;
    System.debug('refused insert: saved');
} catch (DmlException e) {
    System.debug('refused insert ' + e.getTypeName() + ' ' + e.getDmlStatusCode(0) + ' | ' + e.getMessage() + ' | ' + e.getDmlFieldNames(0));
}
System.debug('refused insert ' + counted() + ', id ' + bad.Id + ', memory ' + memory(bad) + ', rows made ' + rowsMade());

mark();
List<Holiday> pair = new List<Holiday>{ make('Ord Hol Good', null, null), make('Ord Hol Bad', 600, 500) };
List<Database.SaveResult> partial = Database.insert(pair, false);
System.debug('partial insert ' + counted() + ', good ' + outcome(partial[0]) + ', bad ' + outcome(partial[1]) + ', rows made ' + rowsMade());
System.debug('partial insert memory good ' + (pair[0].Id != null) + ' ' + memory(pair[0]) + ', bad ' + (pair[1].Id != null) + ' ' + memory(pair[1]));

mark();
List<Holiday> whole = new List<Holiday>{ make('Ord Hol Whole', null, null), make('Ord Hol Bad', 600, 500) };
try {
    insert whole;
} catch (DmlException e) {
    System.debug('whole insert ' + e.getDmlStatusCode(0) + ' row ' + e.getDmlIndex(0) + ' | ' + e.getMessage());
}
System.debug('whole insert ' + counted() + ', good id ' + whole[0].Id + ', memory ' + memory(whole[0]) + ', rows made ' + rowsMade());

Map<String, Holiday> twice = new Map<String, Holiday>();
twice.put('a no name', make(null, null, null));
twice.put('b long name', make('Ord Hol ' + 'x'.repeat(300), null, null));
twice.put('c no name, end before start', make(null, 600, 500));
twice.put('d long name, end before start', make('Ord Hol ' + 'x'.repeat(300), 600, 500));
twice.put('e no name, no minutes', new Holiday(ActivityDate = Date.newInstance(2025, 7, 1), IsAllDay = false));
twice.put('f long name, no minutes', new Holiday(Name = 'Ord Hol ' + 'x'.repeat(300), ActivityDate = Date.newInstance(2025, 7, 1), IsAllDay = false));
twice.put('g no name, end past midnight', make(null, 600, 1500));
twice.put('h long name, end past midnight', make('Ord Hol ' + 'x'.repeat(300), 600, 1500));
twice.put('i no name, recurrence with no day', new Holiday(IsRecurrence = true, RecurrenceType = 'RecursYearly', RecurrenceDayOfMonth = 1, RecurrenceMonthOfYear = 'March', RecurrenceStartDate = Date.newInstance(2026, 6, 1), RecurrenceEndDateOnly = Date.newInstance(2026, 7, 1)));
for (String label : new List<String>(twice.keySet())) {
    System.debug(label + ': ' + outcome(Database.insert(twice.get(label), false)));
}
System.debug('update end before start: ' + outcome(Database.update(new Holiday(Id = a.Id, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false)));
System.debug('update no name, end before start: ' + outcome(Database.update(new Holiday(Id = a.Id, Name = null, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false)));
System.debug('update long name, end before start: ' + outcome(Database.update(new Holiday(Id = a.Id, Name = 'Ord Hol ' + 'x'.repeat(300), IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false)));
System.debug('after refused updates name ' + [SELECT Name, IsAllDay FROM Holiday WHERE Id = :a.Id].Name + ', allday ' + [SELECT IsAllDay FROM Holiday WHERE Id = :a.Id].IsAllDay);

void ask(String label, Database.SaveResult r) {
    System.debug(label + ': ' + outcome(r));
}
ask('only start missing', Database.insert(make('Ord Hol T', 600, null), false));
Holiday noStart = new Holiday(Name = 'Ord Hol T', ActivityDate = Date.newInstance(2025, 7, 1), IsAllDay = false, EndTimeInMinutes = 600);
ask('only end given', Database.insert(noStart, false));
ask('end equals start', Database.insert(make('Ord Hol T', 600, 600), false));
Holiday weekly = new Holiday(Name = 'Ord Hol W', IsRecurrence = true, RecurrenceType = 'RecursDaily', RecurrenceInterval = 1, RecurrenceStartDate = Date.newInstance(2026, 6, 1), RecurrenceEndDateOnly = Date.newInstance(2026, 7, 1), IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500);
ask('recurring insert, end before start', Database.insert(weekly, false));
weekly.EndTimeInMinutes = null;
ask('recurring insert, no end', Database.insert(weekly, false));
weekly.EndTimeInMinutes = 700;
insert weekly;
ask('recurring update, end before start', Database.update(new Holiday(Id = weekly.Id, EndTimeInMinutes = 500), false));
Holiday timed = make('Ord Hol Timed', 600, 700);
insert timed;
ask('timed update, end before start', Database.update(new Holiday(Id = timed.Id, EndTimeInMinutes = 500), false));
ask('timed update, null end', Database.update(new Holiday(Id = timed.Id, EndTimeInMinutes = null), false));
ask('timed update, null both', Database.update(new Holiday(Id = timed.Id, StartTimeInMinutes = null, EndTimeInMinutes = null), false));
ask('timed update with its date, end before start', Database.update(new Holiday(Id = timed.Id, ActivityDate = Date.newInstance(2025, 7, 2), EndTimeInMinutes = 500), false));
ask('all-day update to timed, no minutes', Database.update(new Holiday(Id = a.Id, IsAllDay = false), false));
try {
    update new Holiday(Id = a.Id, IsAllDay = false);
} catch (DmlException e) {
    System.debug('thrown with no minutes: ' + e.getNumDml() + ' | ' + e.getMessage());
}
try {
    for (Database.DeleteResult d : Database.delete(new List<Holiday>{ a, a }, false)) System.debug('unlinked twice row ' + d.isSuccess() + ' ' + errorsOf(d.getErrors()));
} catch (Exception e) {
    System.debug('unlinked twice ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>'));
}

Map<String, Object> described = (Map<String, Object>) JSON.deserializeUntyped(JSON.serialize(Holiday.SObjectType.getDescribe()));
System.debug('triggerable ' + described.get('triggerable') + ', undeletable ' + described.get('undeletable'));

Holiday gone = make('Ord Hol Gone', null, null);
insert gone;
mark();
delete gone;
System.debug('delete ' + counted() + ', left ' + [SELECT COUNT() FROM Holiday WHERE Id = :gone.Id] + ', with ALL ROWS ' + [SELECT COUNT() FROM Holiday WHERE Id = :gone.Id ALL ROWS]);
Holiday linked = [SELECT Id, Name FROM Holiday WHERE Name = 'Sb Full'];
mark();
try {
    delete linked;
} catch (DmlException e) {
    System.debug('linked delete ' + e.getDmlStatusCode(0) + ' | ' + e.getDmlFieldNames(0));
}
System.debug('linked delete ' + counted() + ', left ' + [SELECT COUNT() FROM Holiday WHERE Id = :linked.Id]);
mark();
List<Database.DeleteResult> deletes = Database.delete(new List<Holiday>{ a, linked, gone }, false);
System.debug('partial delete ' + counted());
for (Database.DeleteResult d : deletes) System.debug('partial delete row ' + d.isSuccess() + ' ' + errorsOf(d.getErrors()));
System.debug('partial delete left unlinked ' + [SELECT COUNT() FROM Holiday WHERE Id = :a.Id] + ', linked ' + [SELECT COUNT() FROM Holiday WHERE Id = :linked.Id]);
try {
    for (Database.DeleteResult d : Database.delete(new List<Holiday>{ linked, linked }, false)) System.debug('linked twice row ' + d.isSuccess() + ' ' + errorsOf(d.getErrors()));
} catch (Exception e) {
    System.debug('linked twice ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('0C0[a-zA-Z0-9]{12,15}', '<holiday>'));
}
Database.rollback(sp);
System.debug('rolled back, rows made ' + rowsMade() + ', linked ' + [SELECT COUNT() FROM Holiday WHERE Name = 'Sb Full']);
