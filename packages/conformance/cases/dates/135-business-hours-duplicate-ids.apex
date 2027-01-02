// The Id in "Duplicate id in list", which DML, list types and objects throw it, and the errors of refused Holiday times with and without ActivityDate. Each part is rolled back.
Savepoint sp = Database.setSavepoint();
String errorsOf(List<Database.Error> errors) {
    List<String> texts = new List<String>();
    for (Database.Error e : errors) texts.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return String.join(texts, ' ;; ');
}
void thrown(String label, Exception e, Id own) {
    String full = own;
    Matcher shown = Pattern.compile('list: ([a-zA-Z0-9]+)').matcher(e.getMessage());
    String about = '';
    if (shown.find()) about = ', id length ' + shown.group(1).length() + ', equals own18 ' + shown.group(1).equals(full) + ', equals own15 ' + shown.group(1).equals(full.left(15));
    System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage().replace(full, '<id18>').replace(full.left(15), '<id15>') + about);
}
void deleted(String label, List<Database.DeleteResult> results) {
    for (Database.DeleteResult r : results) System.debug(label + ' row ' + r.isSuccess() + ' ' + errorsOf(r.getErrors()));
}
void updated(String label, List<Database.SaveResult> results) {
    for (Database.SaveResult r : results) System.debug(label + ' row ' + r.isSuccess() + ' ' + errorsOf(r.getErrors()));
}
Account accountRow() {
    Account a = new Account(Name = 'Dup Hol Account');
    insert a;
    return a;
}
Account r1 = accountRow();
try {
    deleted('partial delete Account in List<Account>', Database.delete(new List<Account>{ r1, r1 }, false));
} catch (Exception e) {
    thrown('partial delete Account in List<Account>', e, r1.Id);
}
Account r2 = accountRow();
try {
    updated('partial update Account in List<Account>', Database.update(new List<Account>{ new Account(Id = r2.Id, Name = 'Dup Hol 1'), new Account(Id = r2.Id, Name = 'Dup Hol 2') }, false));
} catch (Exception e) {
    thrown('partial update Account in List<Account>', e, r2.Id);
}
Account r3 = accountRow();
try {
    deleted('partial delete Account in List<SObject>', Database.delete(new List<SObject>{ r3, r3 }, false));
} catch (Exception e) {
    thrown('partial delete Account in List<SObject>', e, r3.Id);
}
Account r4 = accountRow();
try {
    updated('partial update Account in List<SObject>', Database.update(new List<SObject>{ new Account(Id = r4.Id, Name = 'Dup Hol 1'), new Account(Id = r4.Id, Name = 'Dup Hol 2') }, false));
} catch (Exception e) {
    thrown('partial update Account in List<SObject>', e, r4.Id);
}
Account r5 = accountRow();
try {
    deleted('all-or-none delete Account in List<Account>', Database.delete(new List<Account>{ r5, r5 }, true));
} catch (Exception e) {
    thrown('all-or-none delete Account in List<Account>', e, r5.Id);
}
Account r6 = accountRow();
try {
    updated('all-or-none update Account in List<Account>', Database.update(new List<Account>{ new Account(Id = r6.Id, Name = 'Dup Hol 1'), new Account(Id = r6.Id, Name = 'Dup Hol 2') }, true));
} catch (Exception e) {
    thrown('all-or-none update Account in List<Account>', e, r6.Id);
}
Account r7 = accountRow();
try {
    deleted('all-or-none delete Account in List<SObject>', Database.delete(new List<SObject>{ r7, r7 }, true));
} catch (Exception e) {
    thrown('all-or-none delete Account in List<SObject>', e, r7.Id);
}
Account r8 = accountRow();
try {
    updated('all-or-none update Account in List<SObject>', Database.update(new List<SObject>{ new Account(Id = r8.Id, Name = 'Dup Hol 1'), new Account(Id = r8.Id, Name = 'Dup Hol 2') }, true));
} catch (Exception e) {
    thrown('all-or-none update Account in List<SObject>', e, r8.Id);
}
Account held = accountRow();
List<SObject> upcast = new List<Account>{ held, held };
try {
    deleted('partial delete Account, List<Account> held as List<SObject>', Database.delete(upcast, false));
} catch (Exception e) {
    thrown('partial delete Account, List<Account> held as List<SObject>', e, held.Id);
}
Database.rollback(sp);
System.debug('rolled back, accounts ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Dup Hol%']);
// next transaction
delete [SELECT Id FROM Holiday WHERE Name LIKE 'Dup Hol%'];
Savepoint sp = Database.setSavepoint();
Date day = Date.newInstance(2025, 7, 1);
String errorsOf(List<Database.Error> errors) {
    List<String> texts = new List<String>();
    for (Database.Error e : errors) texts.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return String.join(texts, ' ;; ');
}
void thrown(String label, Exception e, Id own) {
    String full = own;
    Matcher shown = Pattern.compile('list: ([a-zA-Z0-9]+)').matcher(e.getMessage());
    String about = '';
    if (shown.find()) about = ', id length ' + shown.group(1).length() + ', equals own18 ' + shown.group(1).equals(full) + ', equals own15 ' + shown.group(1).equals(full.left(15));
    System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage().replace(full, '<id18>').replace(full.left(15), '<id15>') + about);
}
void deleted(String label, List<Database.DeleteResult> results) {
    for (Database.DeleteResult r : results) System.debug(label + ' row ' + r.isSuccess() + ' ' + errorsOf(r.getErrors()));
}
void updated(String label, List<Database.SaveResult> results) {
    for (Database.SaveResult r : results) System.debug(label + ' row ' + r.isSuccess() + ' ' + errorsOf(r.getErrors()));
}
Holiday holidayRow() {
    Holiday h = new Holiday(Name = 'Dup Hol', ActivityDate = Date.newInstance(2025, 7, 1));
    insert h;
    return h;
}
Holiday r1 = holidayRow();
try {
    deleted('partial delete Holiday in List<Holiday>', Database.delete(new List<Holiday>{ r1, r1 }, false));
} catch (Exception e) {
    thrown('partial delete Holiday in List<Holiday>', e, r1.Id);
}
Holiday r2 = holidayRow();
try {
    updated('partial update Holiday in List<Holiday>', Database.update(new List<Holiday>{ new Holiday(Id = r2.Id, Name = 'Dup Hol 1'), new Holiday(Id = r2.Id, Name = 'Dup Hol 2') }, false));
} catch (Exception e) {
    thrown('partial update Holiday in List<Holiday>', e, r2.Id);
}
Holiday r3 = holidayRow();
try {
    deleted('partial delete Holiday in List<SObject>', Database.delete(new List<SObject>{ r3, r3 }, false));
} catch (Exception e) {
    thrown('partial delete Holiday in List<SObject>', e, r3.Id);
}
Holiday r4 = holidayRow();
try {
    updated('partial update Holiday in List<SObject>', Database.update(new List<SObject>{ new Holiday(Id = r4.Id, Name = 'Dup Hol 1'), new Holiday(Id = r4.Id, Name = 'Dup Hol 2') }, false));
} catch (Exception e) {
    thrown('partial update Holiday in List<SObject>', e, r4.Id);
}
Holiday r5 = holidayRow();
try {
    deleted('all-or-none delete Holiday in List<Holiday>', Database.delete(new List<Holiday>{ r5, r5 }, true));
} catch (Exception e) {
    thrown('all-or-none delete Holiday in List<Holiday>', e, r5.Id);
}
Holiday r6 = holidayRow();
try {
    updated('all-or-none update Holiday in List<Holiday>', Database.update(new List<Holiday>{ new Holiday(Id = r6.Id, Name = 'Dup Hol 1'), new Holiday(Id = r6.Id, Name = 'Dup Hol 2') }, true));
} catch (Exception e) {
    thrown('all-or-none update Holiday in List<Holiday>', e, r6.Id);
}
Holiday r7 = holidayRow();
try {
    deleted('all-or-none delete Holiday in List<SObject>', Database.delete(new List<SObject>{ r7, r7 }, true));
} catch (Exception e) {
    thrown('all-or-none delete Holiday in List<SObject>', e, r7.Id);
}
Holiday r8 = holidayRow();
try {
    updated('all-or-none update Holiday in List<SObject>', Database.update(new List<SObject>{ new Holiday(Id = r8.Id, Name = 'Dup Hol 1'), new Holiday(Id = r8.Id, Name = 'Dup Hol 2') }, true));
} catch (Exception e) {
    thrown('all-or-none update Holiday in List<SObject>', e, r8.Id);
}
void ask(String label, Database.SaveResult r) {
    System.debug(label + ': ' + (r.isSuccess() ? 'saved' : errorsOf(r.getErrors())));
}
Holiday allDay = holidayRow();
Holiday recurring = new Holiday(Name = 'Dup Hol R', IsRecurrence = true, RecurrenceType = 'RecursDaily', RecurrenceInterval = 1, RecurrenceStartDate = Date.newInstance(2026, 6, 1), RecurrenceEndDateOnly = Date.newInstance(2026, 7, 1));
insert recurring;
ask('all-day update to timed, end before start, with date', Database.update(new Holiday(Id = allDay.Id, ActivityDate = day, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false));
ask('all-day update to timed, end before start, no date', Database.update(new Holiday(Id = allDay.Id, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false));
ask('recurring all-day update to timed, end before start, with date', Database.update(new Holiday(Id = recurring.Id, ActivityDate = day, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false));
ask('recurring all-day update to timed, end before start, no date', Database.update(new Holiday(Id = recurring.Id, IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false));
ask('new timed, end before start, no date', Database.insert(new Holiday(Name = 'Dup Hol N', IsAllDay = false, StartTimeInMinutes = 600, EndTimeInMinutes = 500), false));
Database.rollback(sp);
System.debug('rolled back, holidays ' + [SELECT COUNT() FROM Holiday WHERE Name LIKE 'Dup Hol%']);
