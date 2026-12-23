@IsTest
private class Tst_StubInJob {
    static List<String> log = new List<String>();

    class Provider implements System.StubProvider {
        Integer calls = 0;
        public Object handleMethodCall(Object stubbed, String method, Type returnType, List<Type> types, List<String> names, List<Object> args) {
            calls++;
            log.add(method + ' ' + calls);
            return returnType == Integer.class ? (Object) 7 : null;
        }
    }

    class Job implements Queueable {
        Stb_Service service;
        public void execute(QueueableContext ctx) {
            log.add('count ' + service.count());
            service.ping();
        }
    }

    @IsTest
    static void queueableHoldingAStub() {
        Provider p = new Provider();
        Job j = new Job();
        j.service = (Stb_Service) Test.createStub(Stb_Service.class, p);
        j.service.ping();
        Test.startTest();
        System.enqueueJob(j);
        Test.stopTest();
        System.assertEquals('ping 1|count 2|count 7|ping 3 provider=1', String.join(log, '|') + ' provider=' + p.calls);
    }

    @IsTest
    static void batchHoldingAStub() {
        insert new Account(Name = 'a');
        Provider p = new Provider();
        Sb_StubBatch b = new Sb_StubBatch();
        b.service = (Stb_Service) Test.createStub(Stb_Service.class, p);
        Test.startTest();
        Database.executeBatch(b);
        Test.stopTest();
        System.assertEquals('ping 1|ping 1 provider=0', String.join(log, '|') + ' provider=' + p.calls);
    }
}
