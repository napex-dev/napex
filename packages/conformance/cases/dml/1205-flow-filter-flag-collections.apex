Account a1 = new Account(Name = 'fop one');
Account a2 = new Account(Name = 'fop two');
insert new List<Account>{ a1, a2 };
List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r01', Pick__c = 'Red', Multi__c = 'Red;Green', Area__c = 'Alpha Beta', Long__c = 'Alpha Beta', Email__c = 'alpha@example.com', Phone__c = '(555) 010-2000', Url__c = 'https://example.com/Alpha', Money__c = 1, Day__c = Date.newInstance(2026, 1, 2), Moment__c = Datetime.newInstanceGmt(2026, 1, 2, 10, 30, 0), Flag__c = true, Link__c = a1.Id),
    new Sb_FiltType__c(Name = 'r02', Pick__c = 'Green', Multi__c = 'Green', Area__c = 'alpha\nsecond line', Long__c = 'alpha', Email__c = 'Beta_x@example.com', Phone__c = '555-010-3000', Url__c = 'http://a%b.com', Money__c = 1.5, Day__c = Date.newInstance(2026, 1, 3), Moment__c = Datetime.newInstanceGmt(2026, 1, 2, 10, 30, 1), Flag__c = false, Link__c = a2.Id),
    new Sb_FiltType__c(Name = 'r03', Pick__c = 'Dark Red', Multi__c = 'Blue;Dark Red', Area__c = 'a_b 100%', Long__c = 'a_b', Email__c = 'gamma@test.org', Phone__c = '+45 12 34 56 78', Url__c = 'www.test.org/a_b', Money__c = 0, Day__c = Date.newInstance(2026, 12, 31), Moment__c = Datetime.newInstanceGmt(2026, 12, 31, 23, 59, 59), Flag__c = true, Link__c = a1.Id),
    new Sb_FiltType__c(Name = 'r04'),
    new Sb_FiltType__c(Name = 'r05', Pick__c = 'Unlisted', Multi__c = 'Blue', Money__c = -1)
};
insert rows;
List<String> modes = new List<String>();
List<String> labels = new List<String>();
List<String> keys = new List<String>();
List<Object> values = new List<Object>();
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags unset'); keys.add(null); values.add(null);
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags null'); keys.add('vFlags'); values.add(null);
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags [true]'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags [false]'); keys.add('vFlags'); values.add(new List<Boolean>{ false });
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags [true,false]'); keys.add('vFlags'); values.add(new List<Boolean>{ true, false });
modes.add('get_flag_in_vFlags'); labels.add('flag_in_vFlags [null]'); keys.add('vFlags'); values.add(new List<Boolean>{ null });
modes.add('get_flag_in_vFlags_not'); labels.add('flag_in_vFlags_not null'); keys.add('vFlags'); values.add(null);
modes.add('get_flag_in_vFlags_not'); labels.add('flag_in_vFlags_not empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('get_flag_in_vFlags_not'); labels.add('flag_in_vFlags_not [one]'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('get_flag_in_vFlags_not'); labels.add('flag_in_vFlags_not [null]'); keys.add('vFlags'); values.add(new List<Boolean>{ null });
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags unset'); keys.add(null); values.add(null);
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags null'); keys.add('vFlags'); values.add(null);
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags [true]'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags [false]'); keys.add('vFlags'); values.add(new List<Boolean>{ false });
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags [true,false]'); keys.add('vFlags'); values.add(new List<Boolean>{ true, false });
modes.add('get_flag_notin_vFlags'); labels.add('flag_notin_vFlags [null]'); keys.add('vFlags'); values.add(new List<Boolean>{ null });
modes.add('get_flag_notin_vFlags_not'); labels.add('flag_notin_vFlags_not null'); keys.add('vFlags'); values.add(null);
modes.add('get_flag_notin_vFlags_not'); labels.add('flag_notin_vFlags_not empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('get_flag_notin_vFlags_not'); labels.add('flag_notin_vFlags_not [one]'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('get_flag_notin_vFlags_not'); labels.add('flag_notin_vFlags_not [null]'); keys.add('vFlags'); values.add(new List<Boolean>{ null });
for (Integer r = 0; r < modes.size(); r++) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => modes[r] };
    if (keys[r] != null) inputs.put(keys[r], values[r]);
    else if (values[r] != null) inputs.putAll((Map<String, Object>) values[r]);
    String line = labels[r] + ' =';
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', inputs);
        i.start();
        Boolean contact = modes[r].startsWith('con_');
        List<SObject> found = (List<SObject>) i.getVariableValue(contact ? 'vContacts' : 'vOut');
        if (found == null) {
            line += ' null';
        } else {
            line += ' ' + found.size() + ':';
            for (SObject row : found) line += ' ' + row.get(contact ? 'FirstName' : 'Name');
        }
    } catch (Exception e) {
        line += ' ' + e.getTypeName() + ' ' + e.getMessage();
    }
    System.debug(line);
}
