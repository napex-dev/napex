@IsTest
private class Tst_SavepointOfRefused {
    private static String state() {
        List<String> names = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'Sbjx%']) names.add(a.Name);
        for (Sb_Formula__c f : [SELECT Name FROM Sb_Formula__c WHERE Name LIKE 'Sbjx%']) names.add(f.Name);
        names.sort();
        return String.join(Sb_SavepointHolder.log, ', ') + ' | ' + names;
    }

    @IsTest
    static void rolledBackInTheRetry() {
        String seen = '';
        for (Database.SaveResult r : Database.insert(new List<Sb_Formula__c>{
            new Sb_Formula__c(Name = 'Sbjx point good'),
            new Sb_Formula__c(Name = 'Sbjx point bad')
        }, false, AccessLevel.SYSTEM_MODE)) {
            seen += r.isSuccess() ? 'saved ' : r.getErrors()[0].getStatusCode() + ' ';
        }
        System.assertEquals('', seen + state());
    }

    @IsTest
    static void rolledBackAfterTheRefusal() {
        String seen = 'accepted';
        try {
            insert as system new Sb_Formula__c(Name = 'Sbjx point bad');
        } catch (DmlException e) {
            seen = 'refused';
        }
        insert as system new Account(Name = 'Sbjx after the refusal');
        try {
            Database.rollback(Sb_SavepointHolder.sp);
            seen += ' rolled back';
        } catch (Exception e) {
            seen += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.assertEquals('', seen + ' ' + state());
    }
}
