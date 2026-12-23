// The stack depth of a Queueable enqueued by a trigger that a job's DML fires, and what a job may do after such DML.
@IsTest
private class Tst_NpspChainDepth {
    class Writer implements Queueable {
        public void execute(QueueableContext ctx) {
            Tst_NpspChainDepthJob.log.add('writer depth ' + System.AsyncInfo.getCurrentQueueableStackDepth());
            insert new Sb_Nest__c(Name = 'Sb_Depth');
            try {
                System.enqueueJob(new Tst_NpspChainDepthJob());
                Tst_NpspChainDepthJob.log.add('after dml ok');
            } catch (Exception e) {
                Tst_NpspChainDepthJob.log.add('after dml ' + e.getMessage());
            }
        }
    }

    @IsTest
    static void afterDmlDirectly() {
        Test.startTest();
        System.enqueueJob(new Writer());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(Tst_NpspChainDepthJob.log, '|'));
    }

    class TriggerWriter implements Queueable {
        public void execute(QueueableContext ctx) {
            insert new Sb_Nest__c(Name = 'Sb_ChainJob');
        }
    }

    @IsTest
    static void childOfATriggerEnqueue() {
        Tst_NpspChainHandler.job = true;
        Test.startTest();
        System.enqueueJob(new TriggerWriter());
        Test.stopTest();
        System.assert(false, 'R: ' + String.join(Tst_NpspChainHandler.log, '|') + ' / ' + String.join(Tst_NpspChainDepthJob.log, '|'));
    }
}
