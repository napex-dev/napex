List<Sb_Flow__c> rows = new List<Sb_Flow__c>();
List<String> notes = new List<String>{ 'Alpha Beta', 'alpha', 'ALPHABET', 'a%b', 'a_b', 'axb', 'a\\b', null, 'éclair', 'o\'k', '100% sure_thing', 'a*b' };
List<Decimal> scores = new List<Decimal>{ 1, 2, 1.5, 0, -1, 3, null, null, 4, 5, 6, 7 };
for (Integer n = 0; n < notes.size(); n++) {
    rows.add(new Sb_Flow__c(Name = 'r' + String.valueOf(101 + n).substring(1), Mode__c = 'fop', Note__c = notes[n], Score__c = scores[n]));
}
insert rows;
List<String> modes = new List<String>();
List<String> labels = new List<String>();
List<String> keys = new List<String>();
List<Object> values = new List<Object>();
List<Boolean> passed = new List<Boolean>();
modes.add('upd_in'); labels.add('upd_in ' + 'unset'); keys.add('vList'); values.add(null); passed.add(false);
modes.add('upd_in'); labels.add('upd_in ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
modes.add('upd_in'); labels.add('upd_in ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
modes.add('upd_in'); labels.add('upd_in ' + '[alpha,a%b]'); keys.add('vList'); values.add(new List<String>{ 'alpha', 'a%b' }); passed.add(true);
modes.add('upd_in'); labels.add('upd_in ' + '[null]'); keys.add('vList'); values.add(new List<String>{ null }); passed.add(true);
modes.add('upd_in'); labels.add('upd_in ' + '[zzz]'); keys.add('vList'); values.add(new List<String>{ 'zzz' }); passed.add(true);
modes.add('upd_notin'); labels.add('upd_notin ' + 'unset'); keys.add('vList'); values.add(null); passed.add(false);
modes.add('upd_notin'); labels.add('upd_notin ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
modes.add('upd_notin'); labels.add('upd_notin ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
modes.add('upd_notin'); labels.add('upd_notin ' + '[alpha,a%b]'); keys.add('vList'); values.add(new List<String>{ 'alpha', 'a%b' }); passed.add(true);
modes.add('upd_notin'); labels.add('upd_notin ' + '[null]'); keys.add('vList'); values.add(new List<String>{ null }); passed.add(true);
modes.add('upd_notin'); labels.add('upd_notin ' + '[zzz]'); keys.add('vList'); values.add(new List<String>{ 'zzz' }); passed.add(true);
modes.add('upd_idin'); labels.add('upd_idin ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
modes.add('upd_idin'); labels.add('upd_idin ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
modes.add('upd_idin'); labels.add('upd_idin ' + 'two'); keys.add('vList'); values.add(new List<String>{ rows[1].Id, rows[0].Id }); passed.add(true);
modes.add('upd_idin'); labels.add('upd_idin ' + 'not an id'); keys.add('vList'); values.add(new List<String>{ 'abc' }); passed.add(true);
modes.add('upd_idnotin'); labels.add('upd_idnotin ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
modes.add('upd_idnotin'); labels.add('upd_idnotin ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
modes.add('upd_idnotin'); labels.add('upd_idnotin ' + 'two'); keys.add('vList'); values.add(new List<String>{ rows[1].Id, rows[0].Id }); passed.add(true);
modes.add('upd_idnotin'); labels.add('upd_idnotin ' + 'not an id'); keys.add('vList'); values.add(new List<String>{ 'abc' }); passed.add(true);
modes.add('upd_contains'); labels.add('upd_contains ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
modes.add('upd_contains'); labels.add('upd_contains ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
modes.add('upd_contains'); labels.add('upd_contains ' + '\'a\''); keys.add('vText'); values.add('a'); passed.add(true);
modes.add('upd_contains'); labels.add('upd_contains ' + '\'_\''); keys.add('vText'); values.add('_'); passed.add(true);
modes.add('upd_contains'); labels.add('upd_contains ' + '\'zzz\''); keys.add('vText'); values.add('zzz'); passed.add(true);
modes.add('upd_starts'); labels.add('upd_starts ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
modes.add('upd_starts'); labels.add('upd_starts ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
modes.add('upd_starts'); labels.add('upd_starts ' + '\'a\''); keys.add('vText'); values.add('a'); passed.add(true);
modes.add('upd_starts'); labels.add('upd_starts ' + '\'_\''); keys.add('vText'); values.add('_'); passed.add(true);
modes.add('upd_starts'); labels.add('upd_starts ' + '\'zzz\''); keys.add('vText'); values.add('zzz'); passed.add(true);
modes.add('upd_ends'); labels.add('upd_ends ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
modes.add('upd_ends'); labels.add('upd_ends ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
modes.add('upd_ends'); labels.add('upd_ends ' + '\'a\''); keys.add('vText'); values.add('a'); passed.add(true);
modes.add('upd_ends'); labels.add('upd_ends ' + '\'_\''); keys.add('vText'); values.add('_'); passed.add(true);
modes.add('upd_ends'); labels.add('upd_ends ' + '\'zzz\''); keys.add('vText'); values.add('zzz'); passed.add(true);
for (Integer r = 0; r < modes.size(); r++) {
    for (Sb_Flow__c row : rows) row.Score__c = null;
    update rows;
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => modes[r] };
    if (passed[r]) inputs.put(keys[r], values[r]);
    String line = labels[r] + ' =';
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Ops', inputs);
        i.start();
    } catch (Exception e) {
        line += ' ' + e.getTypeName() + ' ' + e.getMessage();
    }
    for (Sb_Flow__c row : [SELECT Name FROM Sb_Flow__c WHERE Score__c = 99 ORDER BY Name]) line += ' ' + row.Name;
    System.debug(line);
}
