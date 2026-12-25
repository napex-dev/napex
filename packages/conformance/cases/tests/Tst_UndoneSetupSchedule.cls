@IsTest
private class Tst_UndoneSetupSchedule {
    @TestSetup
    static void setup() {
        System.schedule('Sbjs kept', '0 0 1 * * ?', new Sb_UndoSched('setup kept'));
        Savepoint sp = Database.setSavepoint();
        System.schedule('Sbjs rolled back', '0 0 1 * * ?', new Sb_UndoSched('setup rolled back'));
        Database.rollback(sp);
        try {
            insert as system new Sb_Formula__c(Name = 'Sbjx setup bad');
        } catch (DmlException e) {
        }
    }

    private static String inTheMethod(String name) {
        Test.startTest();
        String seen;
        try {
            System.schedule(name, '0 0 1 * * ?', new Sb_UndoSched('method'));
            seen = 'scheduled';
        } catch (Exception e) {
            seen = e.getTypeName() + ' ' + e.getMessage();
        }
        try {
            Test.stopTest();
        } catch (Exception e) {
            seen += ' | stopTest threw ' + e.getTypeName() + ' ' + e.getMessage();
        }
        List<String> ran = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbja ran%']) ran.add(a.Name);
        ran.sort();
        List<String> jobs = new List<String>();
        for (AsyncApexJob j : [SELECT JobType, Status FROM AsyncApexJob WHERE ApexClass.Name = 'Sb_UndoSched']) jobs.add(j.JobType + ' ' + j.Status);
        jobs.sort();
        List<String> crons = new List<String>();
        for (CronTrigger c : [SELECT CronJobDetail.Name FROM CronTrigger WHERE CronJobDetail.Name LIKE 'Sbjs%']) crons.add(c.CronJobDetail.Name);
        crons.sort();
        return seen + ' | ran ' + ran + ' jobs ' + jobs + ' crons ' + crons;
    }

    @IsTest
    static void keptName() {
        System.assertEquals('', inTheMethod('Sbjs kept'));
    }

    @IsTest
    static void nameRolledBackInTheSetup() {
        System.assertEquals('', inTheMethod('Sbjs rolled back'));
    }

    @IsTest
    static void nameRefusedInTheSetup() {
        System.assertEquals('', inTheMethod('Sbjs refused'));
    }
}
