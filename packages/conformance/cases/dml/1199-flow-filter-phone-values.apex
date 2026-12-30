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
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText null'); keys.add('vText'); values.add(null);
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText \'\''); keys.add('vText'); values.add('');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText 555'); keys.add('vText'); values.add('555');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText (555)'); keys.add('vText'); values.add('(555)');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText \'%\''); keys.add('vText'); values.add('%');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText \'_\''); keys.add('vText'); values.add('_');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText \'zzz\''); keys.add('vText'); values.add('zzz');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText +45 12 34 56 78'); keys.add('vText'); values.add('+45 12 34 56 78');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText 5550102000'); keys.add('vText'); values.add('5550102000');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText 010-2'); keys.add('vText'); values.add('010-2');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText  '); keys.add('vText'); values.add(' ');
modes.add('get_phone_contains_vText'); labels.add('phone_contains_vText +45'); keys.add('vText'); values.add('+45');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText null'); keys.add('vText'); values.add(null);
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText \'\''); keys.add('vText'); values.add('');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText 555'); keys.add('vText'); values.add('555');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText (555)'); keys.add('vText'); values.add('(555)');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText \'%\''); keys.add('vText'); values.add('%');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText \'_\''); keys.add('vText'); values.add('_');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText \'zzz\''); keys.add('vText'); values.add('zzz');
modes.add('get_phone_starts_vText'); labels.add('phone_starts_vText +45 12 34 56 78'); keys.add('vText'); values.add('+45 12 34 56 78');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText null'); keys.add('vText'); values.add(null);
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText \'\''); keys.add('vText'); values.add('');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText 555'); keys.add('vText'); values.add('555');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText (555)'); keys.add('vText'); values.add('(555)');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText \'%\''); keys.add('vText'); values.add('%');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText \'_\''); keys.add('vText'); values.add('_');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText \'zzz\''); keys.add('vText'); values.add('zzz');
modes.add('get_phone_ends_vText'); labels.add('phone_ends_vText +45 12 34 56 78'); keys.add('vText'); values.add('+45 12 34 56 78');
modes.add('get_phone_contains_vText_not'); labels.add('phone_contains_vText_not null'); keys.add('vText'); values.add(null);
modes.add('get_phone_contains_vText_not'); labels.add('phone_contains_vText_not \'\''); keys.add('vText'); values.add('');
modes.add('get_phone_contains_vText_not'); labels.add('phone_contains_vText_not 555'); keys.add('vText'); values.add('555');
modes.add('get_phone_in_vTexts_not'); labels.add('phone_in_vTexts_not null'); keys.add('vTexts'); values.add(null);
modes.add('get_phone_in_vTexts_not'); labels.add('phone_in_vTexts_not empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('get_phone_in_vTexts_not'); labels.add('phone_in_vTexts_not [full]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_in_vTexts_not'); labels.add('phone_in_vTexts_not [null]'); keys.add('vTexts'); values.add(new List<String>{ null });
modes.add('get_phone_in_vTexts_not'); labels.add('phone_in_vTexts_not [null,full]'); keys.add('vTexts'); values.add(new List<String>{ null, '+45 12 34 56 78' });
modes.add('get_phone_notin_vTexts_not'); labels.add('phone_notin_vTexts_not null'); keys.add('vTexts'); values.add(null);
modes.add('get_phone_notin_vTexts_not'); labels.add('phone_notin_vTexts_not empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('get_phone_notin_vTexts_not'); labels.add('phone_notin_vTexts_not [full]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_notin_vTexts_not'); labels.add('phone_notin_vTexts_not [null]'); keys.add('vTexts'); values.add(new List<String>{ null });
modes.add('get_phone_notin_vTexts_not'); labels.add('phone_notin_vTexts_not [null,full]'); keys.add('vTexts'); values.add(new List<String>{ null, '+45 12 34 56 78' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts unset'); keys.add(null); values.add(null);
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [full]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [full other case]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [frag]'); keys.add('vTexts'); values.add(new List<String>{ '555' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [null]'); keys.add('vTexts'); values.add(new List<String>{ null });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [null,full]'); keys.add('vTexts'); values.add(new List<String>{ null, '+45 12 34 56 78' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [\'\']'); keys.add('vTexts'); values.add(new List<String>{ '' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [\'zzz\']'); keys.add('vTexts'); values.add(new List<String>{ 'zzz' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [\'5550102000\']'); keys.add('vTexts'); values.add(new List<String>{ '5550102000' });
modes.add('get_phone_in_vTexts'); labels.add('phone_in_vTexts [\'555-010-3000\']'); keys.add('vTexts'); values.add(new List<String>{ '555-010-3000' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts unset'); keys.add(null); values.add(null);
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts null'); keys.add('vTexts'); values.add(null);
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts empty'); keys.add('vTexts'); values.add(new List<String>());
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [full]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [full other case]'); keys.add('vTexts'); values.add(new List<String>{ '+45 12 34 56 78' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [frag]'); keys.add('vTexts'); values.add(new List<String>{ '555' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [null]'); keys.add('vTexts'); values.add(new List<String>{ null });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [null,full]'); keys.add('vTexts'); values.add(new List<String>{ null, '+45 12 34 56 78' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [\'\']'); keys.add('vTexts'); values.add(new List<String>{ '' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [\'zzz\']'); keys.add('vTexts'); values.add(new List<String>{ 'zzz' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [\'5550102000\']'); keys.add('vTexts'); values.add(new List<String>{ '5550102000' });
modes.add('get_phone_notin_vTexts'); labels.add('phone_notin_vTexts [\'555-010-3000\']'); keys.add('vTexts'); values.add(new List<String>{ '555-010-3000' });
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
