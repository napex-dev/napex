@IsTest
private class Tst_Q90Views2 {
    static void show(List<String> out) {
        System.assertEquals('', String.join(out, '\n'));
    }

    static List<String> views(Id accountId) {
        Account read = [SELECT Id, (SELECT Subject FROM OpenActivities), (SELECT Subject FROM ActivityHistories) FROM Account WHERE Id = :accountId];
        List<String> open = new List<String>();
        for (OpenActivity x : read.OpenActivities) {
            open.add(x.Subject);
        }
        List<String> history = new List<String>();
        for (ActivityHistory x : read.ActivityHistories) {
            history.add(x.Subject);
        }
        return new List<String>{ 'open ' + String.join(open, ' '), 'history ' + String.join(history, ' ') };
    }

    static Event at(Id what, String subject, Integer days, Integer hour) {
        Datetime start = Datetime.newInstance(Date.today().addDays(days), Time.newInstance(hour, 0, 0, 0));
        return new Event(Subject = subject, WhatId = what, StartDateTime = start, EndDateTime = start.addHours(1));
    }

    static Task due(Id what, String subject, Integer days, Boolean done) {
        return new Task(Subject = subject, WhatId = what, ActivityDate = days == null ? null : Date.today().addDays(days), Status = done ? 'Completed' : 'Not Started');
    }

    @IsTest
    static void eventsFirst() {
        Account a = new Account(Name = 'Views');
        insert a;
        insert new List<Event>{ at(a.Id, 'e+2late', 2, 23), at(a.Id, 'e+2early', 2, 1), at(a.Id, 'e-1early', -1, 1), at(a.Id, 'e-1late', -1, 10), at(a.Id, 'e+9', 9, 12), at(a.Id, 'e-9', -9, 12) };
        insert due(a.Id, 't+2', 2, false);
        insert due(a.Id, 'done+9', 9, true);
        insert due(a.Id, 'done-9', -9, true);
        insert due(a.Id, 'done-1', -1, true);
        insert due(a.Id, 'donenull', null, true);
        insert due(a.Id, 't-9', -9, false);
        insert due(a.Id, 'tnull', null, false);
        insert due(a.Id, 't+2b', 2, false);
        show(views(a.Id));
    }

    @IsTest
    static void completedLater() {
        Account a = new Account(Name = 'Later');
        insert a;
        Task first = due(a.Id, 'first', 2, false);
        Task second = due(a.Id, 'second', 1, false);
        Task third = due(a.Id, 'third', 3, false);
        insert new List<Task>{ first, second, third };
        third.Status = 'Completed';
        update third;
        first.Status = 'Completed';
        update first;
        second.Status = 'Completed';
        update second;
        insert at(a.Id, 'future', 5, 12);
        insert at(a.Id, 'past', -5, 12);
        show(views(a.Id));
    }
}
