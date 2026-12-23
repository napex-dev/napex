@IsTest
private class Tst_Reparent {
    private static List<Sb_Parent__c> parents() {
        List<Sb_Parent__c> ps = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'A'), new Sb_Parent__c(Name = 'B') };
        insert ps;
        return ps;
    }

    private static String tried(Sb_Child__c kid, Id parent, Boolean byPut) {
        try {
            if (byPut) kid.put('Parent__c', parent);
            else kid.Parent__c = parent;
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
        return 'assigned';
    }

    @IsTest
    static void assigning() {
        List<Sb_Parent__c> ps = parents();
        Sb_Child__c kid = new Sb_Child__c(Parent__c = ps[0].Id);
        List<String> out = new List<String>{ 'new ' + tried(kid, ps[1].Id, false), 'new put ' + tried(kid, ps[0].Id, true) };
        insert kid;
        out.add('inserted ' + tried(kid, ps[1].Id, false));
        out.add('inserted same ' + tried(kid, ps[0].Id, false));
        out.add('inserted put ' + tried(kid, ps[1].Id, true));
        out.add('queried ' + tried([SELECT Parent__c FROM Sb_Child__c], ps[1].Id, false));
        out.add('queried put ' + tried([SELECT Parent__c FROM Sb_Child__c], ps[1].Id, true));
        out.add('queried without ' + tried([SELECT Id FROM Sb_Child__c], ps[1].Id, false));
        out.add('id only ' + tried(new Sb_Child__c(Id = kid.Id), ps[1].Id, false));
        out.add('id only put ' + tried(new Sb_Child__c(Id = kid.Id), ps[1].Id, true));
        out.add('describe ' + Sb_Child__c.Parent__c.getDescribe().isCreateable() + ' ' + Sb_Child__c.Parent__c.getDescribe().isUpdateable());
        System.assertEquals('', String.join(out, '; '));
    }
}
