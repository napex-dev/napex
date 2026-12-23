@IsTest
private class Tst_OppContactId {
    private static List<Contact> contacts() {
        Account a = new Account(Name = 'Sb');
        insert a;
        List<Contact> cs = new List<Contact>{ new Contact(LastName = 'One', AccountId = a.Id), new Contact(LastName = 'Two', AccountId = a.Id) };
        insert cs;
        return cs;
    }

    private static Opportunity opp() {
        return new Opportunity(Name = 'Sb', StageName = 'Prospecting', CloseDate = Date.newInstance(2020, 2, 2));
    }

    private static String state(List<Contact> cs, Id oppId) {
        List<String> names = new List<String>();
        Id held = [SELECT ContactId FROM Opportunity WHERE Id = :oppId].ContactId;
        names.add(held == null ? 'none' : held == cs[0].Id ? 'One' : 'Two');
        for (OpportunityContactRole r : [SELECT Contact.LastName, IsPrimary, Role FROM OpportunityContactRole WHERE OpportunityId = :oppId ORDER BY Contact.LastName]) {
            names.add(r.Contact.LastName + ' ' + r.IsPrimary + ' ' + r.Role);
        }
        return String.join(names, ', ');
    }

    @IsTest
    static void rolesMoveContactId() {
        List<Contact> cs = contacts();
        Opportunity o = opp();
        insert o;
        List<String> out = new List<String>{ state(cs, o.Id) };
        OpportunityContactRole one = new OpportunityContactRole(OpportunityId = o.Id, ContactId = cs[0].Id);
        insert one;
        out.add(state(cs, o.Id));
        update new OpportunityContactRole(Id = one.Id, IsPrimary = true);
        out.add(state(cs, o.Id));
        OpportunityContactRole two = new OpportunityContactRole(OpportunityId = o.Id, ContactId = cs[1].Id, IsPrimary = true);
        insert two;
        out.add(state(cs, o.Id));
        delete two;
        out.add(state(cs, o.Id));
        System.assertEquals('', String.join(out, ' / '));
    }

    @IsTest
    static void contactIdOnSave() {
        List<Contact> cs = contacts();
        Opportunity o = opp();
        o.ContactId = cs[0].Id;
        insert o;
        List<String> out = new List<String>{ state(cs, o.Id) };
        try {
            o.ContactId = cs[1].Id;
            update o;
            out.add(state(cs, o.Id));
        } catch (Exception e) {
            out.add(e.getMessage());
        }
        System.assertEquals('', String.join(out, ' / '));
    }
}
