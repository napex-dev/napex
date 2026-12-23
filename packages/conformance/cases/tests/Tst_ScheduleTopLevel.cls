@IsTest
private class Tst_ScheduleTopLevel {
    static String jobs() {
        List<String> out = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status, ApexClass.Name FROM AsyncApexJob]) out.add(j.JobType + ' ' + j.Status + ' ' + j.ApexClass.Name);
        out.sort();
        return String.join(out, ',');
    }

    static String triggers() {
        List<String> out = new List<String>();
        for (CronTrigger t : [SELECT State, TimesTriggered, CronJobDetail.Name, CronJobDetail.JobType FROM CronTrigger]) {
            out.add(t.State + ' ' + t.TimesTriggered + ' ' + t.CronJobDetail.Name + ' ' + t.CronJobDetail.JobType);
        }
        out.sort();
        return String.join(out, ',');
    }

    static String after() {
        return 'runs=' + Sb_SchedTop.runs + ' trigger=' + Sb_SchedTop.prefix + ' accounts=' + [SELECT COUNT() FROM Account] + ' jobs=' + jobs() + ' cron=' + triggers();
    }

    @IsTest
    static void everySecondOfTheDay() {
        Test.startTest();
        System.schedule('Sb top', '0 0 0 * * ?', new Sb_SchedTop());
        Test.stopTest();
        System.assert(false, 'R: ' + after());
    }

    @IsTest
    static void withYearField() {
        Test.startTest();
        System.schedule('Sb top year', '0 0 0 * * ? *', new Sb_SchedTop());
        Test.stopTest();
        System.assert(false, 'R: ' + after());
    }

    @IsTest
    static void scheduledBeforeStartTest() {
        System.schedule('Sb top before', '0 0 1 * * ?', new Sb_SchedTop());
        Test.startTest();
        Test.stopTest();
        System.assert(false, 'R: ' + after());
    }

    @IsTest
    static void scheduledThatStartsABatch() {
        insert new Account(Name = 'a');
        Test.startTest();
        System.schedule('Sb top batch', '0 0 0 * * ?', new Sb_SchedBatch());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(Sb_SchedBatch.log, '|') + ' jobs=' + jobs());
    }
}
