// What a flow's Add and Subtract on a Date with no value count from, for users on each side of the date line.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FlowNullDate {
    static void observe(String zone, String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Day', Alias = alias, Email = alias + '@example.com', Username = alias + '.day@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = zone, LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        List<String> seen = new List<String>();
        System.runAs(u) {
            for (String mode : new List<String>{ 'add_vDate', 'sub_vDate' }) {
                Flow.Interview f = Flow.Interview.createInterview('Sb_Calc', new Map<String, Object>{ 'vMode' => mode, 'vBy' => 3 });
                f.start();
                Date out = Date.valueOf(String.valueOf(f.getVariableValue('vDate')));
                seen.add(mode + ' ' + Date.today().daysBetween(out));
            }
        }
        Assert.fail(String.join(seen, ' | '));
    }

    @IsTest
    static void aheadOfGmt() { observe('Pacific/Kiritimati', 'kiri'); }

    @IsTest
    static void behindGmt() { observe('Pacific/Pago_Pago', 'pago'); }
}
