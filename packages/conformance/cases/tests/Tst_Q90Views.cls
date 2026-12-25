@IsTest
private class Tst_Q90Views {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest
    static void activityOrder() {
        Account a = new Account(Name = 'Views');
        insert a;
        Date today = Date.today();
        List<Task> tasks = new List<Task>();
        List<Integer> days = new List<Integer>{ 3, null, 2, 5, 3 };
        List<String> priorities = new List<String>{ 'Low', 'Normal', 'High', 'Normal', 'High' };
        for (Integer i = 0; i < days.size(); i++) {
            Date due = days[i] == null ? null : today.addDays(days[i]);
            tasks.add(new Task(Subject = 'open' + i, WhatId = a.Id, ActivityDate = due, Priority = priorities[i]));
            tasks.add(new Task(Subject = 'done' + i, WhatId = a.Id, ActivityDate = due, Priority = priorities[i], Status = 'Completed'));
        }
        insert tasks;
        List<Event> events = new List<Event>();
        List<Integer> offsets = new List<Integer>{ 2, 4, 8, -2, -4, 6, -6 };
        for (Integer i = 0; i < offsets.size(); i++) {
            Datetime start = Datetime.newInstance(today.addDays(offsets[i]), Time.newInstance(12, 0, 0, 0));
            events.add(new Event(Subject = 'event' + i, WhatId = a.Id, StartDateTime = start, EndDateTime = start.addHours(1)));
        }
        insert events;
        Account read = [SELECT Id, (SELECT Subject FROM OpenActivities), (SELECT Subject FROM ActivityHistories) FROM Account WHERE Id = :a.Id];
        List<String> open = new List<String>();
        for (OpenActivity x : read.OpenActivities) {
            open.add(x.Subject);
        }
        List<String> history = new List<String>();
        for (ActivityHistory x : read.ActivityHistories) {
            history.add(x.Subject);
        }
        show(new List<String>{ 'open ' + String.join(open, ' '), 'history ' + String.join(history, ' ') });
    }
}
