@IsTest
private class Tst_Email {
    static Messaging.SingleEmailMessage mail() {
        Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
        m.setToAddresses(new List<String>{ 'a@example.invalid' });
        m.setSubject('Sandbar');
        m.setPlainTextBody('x');
        m.setSaveAsActivity(false);
        return m;
    }

    @IsTest
    static void startsAtZero() {
        System.assertEquals(0, Limits.getEmailInvocations());
        System.assertEquals(10, Limits.getLimitEmailInvocations());
    }

    @IsTest
    static void sendCountsInTest() {
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail(), mail() });
        System.assertEquals(2, rs.size());
        System.assert(rs[0].isSuccess());
        System.assertEquals(0, rs[0].getErrors().size());
        System.assertEquals(1, Limits.getEmailInvocations());
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() });
        System.assertEquals(2, Limits.getEmailInvocations());
    }

    @IsTest
    static void failedSendDoesNotCount() {
        Messaging.SingleEmailMessage none = new Messaging.SingleEmailMessage();
        none.setSubject('x');
        none.setPlainTextBody('x');
        try {
            Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ none });
            System.assert(false, 'no throw');
        } catch (EmailException e) {
            System.assert(e.getMessage().contains('REQUIRED_FIELD_MISSING'), e.getMessage());
        }
        System.assertEquals(0, Limits.getEmailInvocations());
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ none }, false);
        System.assert(!rs[0].isSuccess());
        System.assertEquals(1, Limits.getEmailInvocations());
    }

    @IsTest
    static void startTestHasItsOwnCount() {
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() });
        Test.startTest();
        System.assertEquals(0, Limits.getEmailInvocations());
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() });
        Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() });
        System.assertEquals(2, Limits.getEmailInvocations());
        Test.stopTest();
        System.assertEquals(1, Limits.getEmailInvocations());
    }

    @IsTest
    static void reserveCapacityInTest() {
        Messaging.reserveSingleEmailCapacity(1);
        System.assertEquals(0, Limits.getEmailInvocations());
        try {
            Messaging.reserveSingleEmailCapacity(5000000);
            System.assert(false, 'no throw');
        } catch (HandledException e) {
            System.assertEquals('The daily limit for the org would be exceeded by this request', e.getMessage());
        }
    }

    @IsTest
    static void emailTemplatesQueryableInTest() {
        System.assert([SELECT COUNT() FROM EmailTemplate] >= 0);
    }

    @IsTest
    static void orgWideEmailAddressesQueryableInTest() {
        System.assertEquals(0, [SELECT COUNT() FROM OrgWideEmailAddress]);
    }

    @IsTest
    static void tooManyInvocationsUncaught() {
        for (Integer i = 0; i < 11; i++) {
            Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() }, false);
        }
    }

    @IsTest
    static void sendFromAsyncJobCountsThere() {
        Test.startTest();
        System.enqueueJob(new Sender());
        Test.stopTest();
        System.assertEquals(0, Limits.getEmailInvocations());
        System.assertEquals(1, [SELECT COUNT() FROM Account WHERE Name = 'mailed1']);
    }

    class Sender implements Queueable {
        public void execute(QueueableContext ctx) {
            Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ mail() });
            insert new Account(Name = 'mailed' + Limits.getEmailInvocations());
        }
    }
}
