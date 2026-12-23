// SObject.put of a value that does not fit the field's type: a String into a Datetime, Date, number and checkbox field, by name and by field token.
List<SObject> targets = new List<SObject>{ new Task(), new Opportunity(), new Account(), new Task(), new Task() };
List<String> names = new List<String>{ 'ReminderDateTime', 'CloseDate', 'NumberOfEmployees', 'IsReminderSet', 'ReminderDateTime' };
List<Object> values = new List<Object>{ 'not a datetime', 'not a date', 'not a number', 'not a boolean', 12 };
for (Integer i = 0; i < targets.size(); i++) {
    try {
        targets[i].put(names[i], values[i]);
        System.debug(names[i] + ' ok ' + targets[i].get(names[i]));
    } catch (Exception e) {
        System.debug(names[i] + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
Task t = new Task();
try {
    t.put(Task.ReminderDateTime, 'not a datetime');
    System.debug('token ok ' + t.ReminderDateTime);
} catch (Exception e) {
    System.debug('token ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    t.put('ReminderDateTime', '2024-01-02 03:04:05');
    System.debug('text datetime ' + t.ReminderDateTime);
} catch (Exception e) {
    System.debug('text datetime ' + e.getTypeName() + ': ' + e.getMessage());
}
