@IsTest
private class Tst_MixedDmlCustomSetting {
    // Whether a custom setting (hierarchy or list) is a setup object or a data object for mixed DML: each step's outcome is shown by the failure.
    static String attempt(String label, Database.SaveResult r) {
        return label + (r.isSuccess() ? ' ok' : ' ' + r.getErrors()[0].getStatusCode());
    }

    static Group queue(String name) {
        return new Group(Name = name, DeveloperName = name, Type = 'Queue');
    }

    static Sb_Hier__c hierarchy() {
        return new Sb_Hier__c(SetupOwnerId = UserInfo.getUserId(), Guard__c = true);
    }

    @IsTest
    static void queueThenAccount() {
        List<String> log = new List<String>();
        log.add(attempt('queue', Database.insert(queue('Sb_Mixed_A'), false)));
        log.add(attempt('account', Database.insert(new Account(Name = 'Mixed Account'), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }

    @IsTest
    static void queueThenHierarchy() {
        List<String> log = new List<String>();
        log.add(attempt('queue', Database.insert(queue('Sb_Mixed_B'), false)));
        log.add(attempt('hierarchy', Database.insert(hierarchy(), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }

    @IsTest
    static void accountThenHierarchyThenQueue() {
        List<String> log = new List<String>();
        log.add(attempt('account', Database.insert(new Account(Name = 'Mixed Account'), false)));
        log.add(attempt('hierarchy', Database.insert(hierarchy(), false)));
        log.add(attempt('queue', Database.insert(queue('Sb_Mixed_C'), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }

    @IsTest
    static void queueThenList() {
        List<String> log = new List<String>();
        log.add(attempt('queue', Database.insert(queue('Sb_Mixed_D'), false)));
        log.add(attempt('list', Database.insert(new Sb_List__c(Name = 'one'), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }

    @IsTest
    static void accountThenGroupMember() {
        List<String> log = new List<String>();
        log.add(attempt('account', Database.insert(new Account(Name = 'Mixed Account'), false)));
        Group regular = new Group(Name = 'Sb Mixed Regular', DeveloperName = 'Sb_Mixed_Regular', Type = 'Regular');
        log.add(attempt('regular group', Database.insert(regular, false)));
        log.add(attempt('member', Database.insert(new GroupMember(GroupId = regular.Id, UserOrGroupId = UserInfo.getUserId()), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }

    @IsTest
    static void queueThenRunAsThenHierarchy() {
        List<String> log = new List<String>();
        log.add(attempt('queue', Database.insert(queue('Sb_Mixed_E'), false)));
        System.runAs(new User(Id = UserInfo.getUserId())) {
            log.add(attempt('account in runAs', Database.insert(new Account(Name = 'Mixed Account'), false)));
        }
        log.add(attempt('hierarchy', Database.insert(hierarchy(), false)));
        System.assertEquals('shown by the failure', String.join(log, ', '));
    }
}
