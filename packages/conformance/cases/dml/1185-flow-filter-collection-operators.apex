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
for (String m : new List<String>{ 'in', 'notin' }) {
    modes.add(m); labels.add(m + ' ' + 'unset'); keys.add('vList'); values.add(null); passed.add(false);
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'alpha\']'); keys.add('vList'); values.add(new List<String>{ 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'ALPHA\',\'axb\']'); keys.add('vList'); values.add(new List<String>{ 'ALPHA', 'axb' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'%\']'); keys.add('vList'); values.add(new List<String>{ '%' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'a%\']'); keys.add('vList'); values.add(new List<String>{ 'a%' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'a%b\']'); keys.add('vList'); values.add(new List<String>{ 'a%b' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'a_b\']'); keys.add('vList'); values.add(new List<String>{ 'a_b' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'a\\b\']'); keys.add('vList'); values.add(new List<String>{ 'a\\b' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'*\']'); keys.add('vList'); values.add(new List<String>{ '*' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null]'); keys.add('vList'); values.add(new List<String>{ null }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null,\'alpha\']'); keys.add('vList'); values.add(new List<String>{ null, 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'\']'); keys.add('vList'); values.add(new List<String>{ '' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'\',\'alpha\']'); keys.add('vList'); values.add(new List<String>{ '', 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\' \']'); keys.add('vList'); values.add(new List<String>{ ' ' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'alpha\',\'alpha\']'); keys.add('vList'); values.add(new List<String>{ 'alpha', 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'alpha \']'); keys.add('vList'); values.add(new List<String>{ 'alpha ' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'o\'k\']'); keys.add('vList'); values.add(new List<String>{ 'o\'k' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'zzz\']'); keys.add('vList'); values.add(new List<String>{ 'zzz' }); passed.add(true);
}
for (String m : new List<String>{ 'in_or', 'notin_or', 'in_not', 'notin_not' }) {
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[\'alpha\']'); keys.add('vList'); values.add(new List<String>{ 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null]'); keys.add('vList'); values.add(new List<String>{ null }); passed.add(true);
}
for (Integer r = 0; r < modes.size(); r++) {
    Map<String, Object> inputs = new Map<String, Object>{ 'vMode' => modes[r] };
    if (passed[r]) inputs.put(keys[r], values[r]);
    String line = labels[r] + ' =';
    try {
        Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Ops', inputs);
        i.start();
        List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
        if (found == null) {
            line += ' null';
        } else {
            line += ' ' + found.size() + ':';
            for (SObject row : found) line += ' ' + row.get('Name');
        }
    } catch (Exception e) {
        line += ' ' + e.getTypeName() + ' ' + e.getMessage();
    }
    System.debug(line);
}
