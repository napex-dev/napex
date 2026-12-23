// Record-triggered flows run for a save made in @TestSetup and in the async jobs of a test (spec #52, story 19). Sb_Rev_Task (after save, entry Mode__c = rev_task) makes the Task rev:<Name>.
@IsTest
private class Tst_FlowSetupAndJobs {
    class Make implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Sb_Flow__c(Name = 'queued', Mode__c = 'rev_task');
        }
    }

    @future
    static void makeFuture() {
        insert new Sb_Flow__c(Name = 'future', Mode__c = 'rev_task');
    }

    static Integer tasks(String name) {
        return [SELECT COUNT() FROM Task WHERE Subject = :('rev:' + name)];
    }

    @TestSetup
    static void setup() {
        insert new Sb_Flow__c(Name = 'setup', Mode__c = 'rev_task');
        System.assertEquals(1, tasks('setup'), 'in @TestSetup itself');
    }

    @IsTest
    static void setupFlowsRan() {
        System.assertEquals(1, tasks('setup'), 'the Task of the flow that ran in @TestSetup');
    }

    @IsTest
    static void queueableFlowsRun() {
        Test.startTest();
        System.enqueueJob(new Make());
        Test.stopTest();
        System.assertEquals(1, [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'queued']);
        System.assertEquals(1, tasks('queued'), 'the flow ran for the save in the job');
    }

    @IsTest
    static void futureFlowsRun() {
        Test.startTest();
        makeFuture();
        Test.stopTest();
        System.assertEquals(1, tasks('future'), 'the flow ran for the save in the future method');
    }
}
