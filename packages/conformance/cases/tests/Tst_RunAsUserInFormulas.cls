// $User in a FormulaEval formula, and $Flow.CurrentDate in a record-triggered flow, inside System.runAs of a user in another time zone and locale.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_RunAsUserInFormulas {
    static User mk(String alias, String zone) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Uf' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.uf@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = zone, LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static String user(String text) {
        try {
            FormulaEval.FormulaInstance fx = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withGlobalVariables(FormulaEval.FormulaGlobal.values()).withFormula(text).build();
            return String.valueOf(fx.evaluate(new Account()));
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void formulaGlobals() {
        User u = mk('ufgl', 'Europe/Copenhagen');
        List<String> formulas = new List<String>{ 'TEXT($User.LocaleSidKey)', 'TEXT($User.TimeZoneSidKey)', '$User.LastName' };
        List<String> outside = new List<String>();
        for (String f : formulas) outside.add(user(f));
        List<String> out = new List<String>();
        System.runAs(u) {
            for (Integer i = 0; i < formulas.size(); i++) out.add(formulas[i] + ' differs inside runAs ' + (user(formulas[i]) != outside[i]));
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void flowCurrentDate() {
        User east = mk('ufea', 'Pacific/Kiritimati');
        User west = mk('ufwe', 'Pacific/Pago_Pago');
        List<String> out = new List<String>();
        for (User u : new List<User>{ east, west }) {
            System.runAs(u) {
                Sb_Flow__c f = new Sb_Flow__c(Mode__c = 'clock');
                insert as system f;
                String day = [SELECT Description FROM Task WITH SYSTEM_MODE ORDER BY CreatedDate DESC, Id DESC LIMIT 1].Description.substringBefore('|');
                out.add(u.TimeZoneSidKey + ' today ' + (day == String.valueOf(Date.today())) + ' gmt ' + (day == String.valueOf(DateTime.now().dateGmt())));
                delete as system [SELECT Id FROM Task WITH SYSTEM_MODE];
            }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
