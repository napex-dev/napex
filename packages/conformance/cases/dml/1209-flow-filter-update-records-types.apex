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
modes.add('upd_pick_in_vTexts'); labels.add('upd_pick_in_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('upd_pick_in_vTexts'); labels.add('upd_pick_in_vTexts value'); keys.add('vTexts'); values.add(new List<String>{ 'Red' });
modes.add('upd_pick_in_vTexts'); labels.add('upd_pick_in_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('upd_pick_notin_vTexts'); labels.add('upd_pick_notin_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('upd_pick_notin_vTexts'); labels.add('upd_pick_notin_vTexts value'); keys.add('vTexts'); values.add(new List<String>{ 'Red' });
modes.add('upd_pick_notin_vTexts'); labels.add('upd_pick_notin_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('upd_multi_in_vTexts'); labels.add('upd_multi_in_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('upd_multi_in_vTexts'); labels.add('upd_multi_in_vTexts value'); keys.add('vTexts'); values.add(new List<String>{ 'Green' });
modes.add('upd_multi_in_vTexts'); labels.add('upd_multi_in_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('upd_multi_notin_vTexts'); labels.add('upd_multi_notin_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('upd_multi_notin_vTexts'); labels.add('upd_multi_notin_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('upd_email_contains_vText'); labels.add('upd_email_contains_vText null'); keys.add('vText'); values.add(null);
modes.add('upd_email_contains_vText'); labels.add('upd_email_contains_vText value'); keys.add('vText'); values.add('alpha');
modes.add('upd_day_in_vDays'); labels.add('upd_day_in_vDays null'); keys.add('vDays'); values.add(null);
modes.add('upd_day_in_vDays'); labels.add('upd_day_in_vDays empty'); keys.add('vDays'); values.add(new List<Date>());
modes.add('upd_day_notin_vDays'); labels.add('upd_day_notin_vDays null'); keys.add('vDays'); values.add(null);
modes.add('upd_day_notin_vDays'); labels.add('upd_day_notin_vDays empty'); keys.add('vDays'); values.add(new List<Date>());
modes.add('upd_flag_in_vFlags'); labels.add('upd_flag_in_vFlags null'); keys.add('vFlags'); values.add(null);
modes.add('upd_flag_in_vFlags'); labels.add('upd_flag_in_vFlags value'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('upd_flag_in_vFlags'); labels.add('upd_flag_in_vFlags empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('upd_flag_notin_vFlags'); labels.add('upd_flag_notin_vFlags null'); keys.add('vFlags'); values.add(null);
modes.add('upd_flag_notin_vFlags'); labels.add('upd_flag_notin_vFlags value'); keys.add('vFlags'); values.add(new List<Boolean>{ true });
modes.add('upd_flag_notin_vFlags'); labels.add('upd_flag_notin_vFlags empty'); keys.add('vFlags'); values.add(new List<Boolean>());
modes.add('upd_money_in_vMoneys'); labels.add('upd_money_in_vMoneys null'); keys.add('vMoneys'); values.add(null);
modes.add('upd_money_in_vMoneys'); labels.add('upd_money_in_vMoneys value'); keys.add('vMoneys'); values.add(new List<Decimal>{ 1 });
modes.add('upd_money_in_vMoneys'); labels.add('upd_money_in_vMoneys empty'); keys.add('vMoneys'); values.add(new List<Decimal>());
modes.add('upd_money_notin_vMoneys'); labels.add('upd_money_notin_vMoneys null'); keys.add('vMoneys'); values.add(null);
modes.add('upd_money_notin_vMoneys'); labels.add('upd_money_notin_vMoneys value'); keys.add('vMoneys'); values.add(new List<Decimal>{ 1 });
modes.add('upd_money_notin_vMoneys'); labels.add('upd_money_notin_vMoneys empty'); keys.add('vMoneys'); values.add(new List<Decimal>());
for (Integer r = 0; r < modes.size(); r++) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => modes[r] };
    if (keys[r] != null) inputs.put(keys[r], values[r]);
    else if (values[r] != null) inputs.putAll((Map<String, Object>) values[r]);
    String line = labels[r] + ' =';
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', inputs);
        i.start();
    } catch (Exception e) {
        line += ' ' + e.getTypeName() + ' ' + e.getMessage();
    }
    Set<Id> hit = new Map<Id, Sb_FiltType__c>([SELECT Id FROM Sb_FiltType__c WHERE Name = 'upd']).keySet();
    for (Sb_FiltType__c row : rows) if (hit.contains(row.Id)) line += ' ' + row.Name;
    update rows;
    System.debug(line);
}
