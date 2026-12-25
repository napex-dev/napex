// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// A Task whose Status has no TaskStatus row, or differs from one in case or spaces: IsClosed and CompletedDateTime on insert and on update. Observations are reported through Assert.fail.
@IsTest
private class Tst_TaskStatusUnlisted {
    static String row(Id id) {
        Task t = [SELECT Status, IsClosed, CompletedDateTime FROM Task WHERE Id = :id];
        return '"' + t.Status + '" closed ' + t.IsClosed + ' completed ' + (t.CompletedDateTime != null);
    }

    @IsTest static void statuses() {
        List<String> out = new List<String>();
        for (String status : new List<String>{ 'Sb Unlisted', 'completed', 'COMPLETED', ' Completed ', 'Completed' }) {
            Task t = new Task(Subject = 'status', Status = status);
            try { insert t; out.add('insert ' + row(t.Id)); } catch (DmlException e) { out.add('insert "' + status + '" ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0)); }
        }
        Task t = new Task(Subject = 'moves', Status = 'Completed');
        insert t;
        for (String status : new List<String>{ 'Sb Unlisted', 'Completed', 'completed', 'Not Started' }) {
            t.Status = status;
            try { update t; out.add('update ' + row(t.Id)); } catch (DmlException e) { out.add('update "' + status + '" ' + e.getDmlStatusCode(0) + ' ' + e.getDmlMessage(0)); }
        }
        out.add('query ' + [SELECT COUNT() FROM Task WHERE Status = 'completed']);
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest static void reopened() {
        List<String> out = new List<String>();
        Task t = new Task(Subject = 'fresh', Status = 'Not Started');
        insert t;
        for (String status : new List<String>{ 'Completed', 'Deferred', 'Completed' }) {
            update new Task(Id = t.Id, Status = status);
            out.add(row(t.Id));
        }
        Assert.fail(String.join(out, ' | '));
    }

    static String path(String first, List<String> statuses) {
        Task t = new Task(Subject = 'path', Status = first);
        insert t;
        List<String> out = new List<String>{ row(t.Id) };
        for (String status : statuses) {
            update new Task(Id = t.Id, Status = status);
            out.add(row(t.Id));
        }
        return String.join(out, ', ');
    }

    @IsTest static void paths() {
        Assert.fail(String.join(new List<String>{
            'unlisted first ' + path('Sb Unlisted', new List<String>{ 'Completed' }),
            'open unlisted closed ' + path('Not Started', new List<String>{ 'Sb Unlisted', 'Completed' }),
            'closed open closed ' + path('Completed', new List<String>{ 'Not Started', 'Completed' }),
            'closed twice over ' + path('Completed', new List<String>{ 'Not Started', 'Completed', 'Deferred', 'Completed' }),
            'open closed twice ' + path('Not Started', new List<String>{ 'Completed', 'Not Started', 'Completed', 'Not Started', 'Completed' })
        }, ' | '));
    }
}
