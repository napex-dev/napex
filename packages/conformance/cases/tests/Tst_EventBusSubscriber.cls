// Observations are reported through Assert.fail so the recording carries them in the method's message.
// Every query names Sb_Event_Trg: the scratch org may hold other triggers on Sb_Event__e that cases of other areas deployed.
@IsTest
private class Tst_EventBusSubscriber {
    static String rows(String topic) {
        List<String> out = new List<String>();
        for (EventBusSubscriber s : [SELECT Name, Topic, Type, Retries, LastError, Status FROM EventBusSubscriber WHERE Topic = :topic AND Type = 'ApexTrigger' AND Name = 'Sb_Event_Trg']) {
            out.add(s.Name + '|' + s.Topic + '|' + s.Type + '|' + s.Retries + '|' + s.LastError + '|' + s.Status);
        }
        return out.size() + ' ' + out;
    }

    @IsTest
    static void rowAfterDelivery() {
        String before = rows('Sb_Event__e');
        Test.startTest();
        EventBus.publish(new List<Sb_Event__e>{ new Sb_Event__e(Note__c = 'a', Count__c = 1) });
        Test.getEventBus().deliver();
        Test.stopTest();
        Assert.fail('before ' + before + ' after ' + rows('Sb_Event__e') + ' other ' + rows('Sb_None__e') + ' trig rows ' + [SELECT COUNT() FROM Sb_Trig__c]);
    }

    @IsTest
    static void noPublish() {
        Assert.fail('none ' + rows('Sb_Event__e'));
    }

    @IsTest
    static void singleRowAssignment() {
        Test.startTest();
        EventBus.publish(new Sb_Event__e(Note__c = 'b', Count__c = 2));
        Test.stopTest();
        EventBusSubscriber s = [SELECT Retries, LastError FROM EventBusSubscriber WHERE Topic = 'Sb_Event__e' AND Type = 'ApexTrigger' AND Name = 'Sb_Event_Trg'];
        Assert.fail('single retries ' + s.Retries + ' lastError ' + s.LastError);
    }
}
