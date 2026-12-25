public with sharing class Sb_Probe {
    @AuraEnabled
    public static String one(Sb_ProbeArg arg) {
        return arg == null ? 'null' : arg.seen();
    }

    @AuraEnabled
    public static List<String> many(List<Sb_ProbeArg> args) {
        List<String> out = new List<String>();
        for (Sb_ProbeArg arg : args) {
            out.add(arg == null ? 'null' : arg.seen());
        }
        return out;
    }

    @AuraEnabled
    public static String fixed(Sb_ProbeFixed arg) {
        return arg == null ? 'null' : 'name=' + arg.name + ' made=' + arg.made;
    }

    @AuraEnabled(cacheable=true)
    public static String accountName(Id accountId) {
        return [SELECT Name FROM Account WHERE Id = :accountId].Name;
    }

    @AuraEnabled
    public static void rename(Id accountId, String name) {
        update new Account(Id = accountId, Name = name);
    }

    @AuraEnabled
    public static String plain(Sb_ProbePlain arg) {
        return arg == null ? 'null' : arg.seen();
    }

    @AuraEnabled
    public static String started(Sb_ProbeStarted arg) {
        return arg == null ? 'null' : arg.seen();
    }

    @AuraEnabled
    public static String built(Sb_ProbeBuilt arg) {
        return arg == null ? 'null' : arg.seen();
    }

    @AuraEnabled
    public static String fields(Sb_ProbeFields arg) {
        return arg == null ? 'null' : arg.seen();
    }

    @AuraEnabled
    public static void crowd(List<String> names, List<String> phones) {
        List<Account> made = new List<Account>();
        for (Integer i = 0; i < names.size(); i++) {
            made.add(new Account(Name = names[i], Phone = i < phones.size() ? phones[i] : null));
        }
        insert made;
    }

    @AuraEnabled
    public static void touch(List<String> names) {
        List<Account> found = [SELECT Id FROM Account WHERE Name IN :names];
        for (Account row : found) {
            row.Site = 'touched';
        }
        update found;
    }

    @AuraEnabled
    public static void clean() {
        delete [SELECT Id FROM Contact WHERE LastName LIKE 'Sb Probe%'];
        delete [SELECT Id FROM Sb_UiData__c WHERE Name LIKE 'Sb Probe%' OR Name IN ('typed', 'Sb')];
        delete [SELECT Id FROM Account WHERE Name LIKE 'Sb Probe%' OR Name LIKE '%Zorv%' OR Name LIKE '%Qelm%' OR Name LIKE 'Yarn %'];
    }

    @AuraEnabled
    public static void fail() {
        throw new AuraHandledException('Sb failed');
    }
}
