public class Sb_PutParentOld {
    public static String run() {
        Account a = new Account(Name = 'Sb Parent');
        insert a;
        Opportunity o = new Opportunity(Name = 'Sb Put', StageName = 'Prospecting', CloseDate = Date.newInstance(2026, 1, 2));
        String out = '';
        try {
            o.put('Account', a);
            out += '1 ' + o.Account.Name + ' ' + o.AccountId;
            o.put('Account', new Account(Name = 'Sb Unsaved'));
            out += ' | 2 ' + o.Account.Name + ' ' + o.AccountId;
            o.put('Account', null);
            out += ' | 3 ' + o.Account + ' ' + o.AccountId;
        } catch (Exception e) {
            out += ' ' + e.getTypeName() + ': ' + e.getMessage();
        }
        try {
            o.put('Account', 'text');
        } catch (Exception e) {
            out += ' | 4 ' + e.getTypeName() + ': ' + e.getMessage();
        }
        return out;
    }
}
