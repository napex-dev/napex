// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ApexClassRows {
    @IsTest
    static void ownClassRow() {
        List<String> out = new List<String>();
        List<ApexClass> mine = [SELECT Id, Name, NamespacePrefix, Status, IsValid FROM ApexClass WHERE Name = 'Tst_ApexClassRows' AND NamespacePrefix = NULL];
        out.add('own ' + mine.size() + ' ' + (mine.isEmpty() ? '' : mine[0].Status + ' ' + mine[0].IsValid + ' prefix ' + String.valueOf(mine[0].Id).left(3)));
        out.add('missing ' + [SELECT COUNT() FROM ApexClass WHERE Name = 'Sb_No_Such_Class']);
        out.add('package classes ' + ([SELECT COUNT() FROM ApexClass WHERE NamespacePrefix = 'btcdev'] > 0));
        if (!mine.isEmpty()) {
            out.add('access rows ' + [SELECT COUNT() FROM SetupEntityAccess WHERE SetupEntityId = :mine[0].Id]);
        }
        out.add('trigger row ' + [SELECT COUNT() FROM ApexTrigger WHERE Name = 'Sb_Event_Trg']);
        Assert.fail(String.join(out, ' | '));
    }
}
