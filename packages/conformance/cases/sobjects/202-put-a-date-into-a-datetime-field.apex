// A Date put into a Datetime field: what the field reads as and how the record serializes (the value itself: case dates/009).
Task t = new Task(Subject = 'date into datetime');
t.put('ReminderDateTime', Date.newInstance(2024, 1, 2));
Object held = t.get('ReminderDateTime');
System.debug('field ' + t.ReminderDateTime);
System.debug(JSON.serialize(t));
