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
for (String m : new List<String>{ 'in_num', 'notin_num' }) {
    modes.add(m); labels.add(m + ' ' + 'unset'); keys.add('vNums'); values.add(null); passed.add(false);
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vNums'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'empty'); keys.add('vNums'); values.add(new List<Decimal>()); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[1]'); keys.add('vNums'); values.add(new List<Decimal>{ 1 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[1.0, 2]'); keys.add('vNums'); values.add(new List<Decimal>{ 1.0, 2 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null]'); keys.add('vNums'); values.add(new List<Decimal>{ null }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[0]'); keys.add('vNums'); values.add(new List<Decimal>{ 0 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[-1]'); keys.add('vNums'); values.add(new List<Decimal>{ -1 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[1.5]'); keys.add('vNums'); values.add(new List<Decimal>{ 1.5 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[1.504]'); keys.add('vNums'); values.add(new List<Decimal>{ 1.504 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[1.495]'); keys.add('vNums'); values.add(new List<Decimal>{ 1.495 }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[99]'); keys.add('vNums'); values.add(new List<Decimal>{ 99 }); passed.add(true);
}
for (String m : new List<String>{ 'in_id', 'notin_id' }) {
    modes.add(m); labels.add(m + ' ' + 'unset'); keys.add('vList'); values.add(null); passed.add(false);
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vList'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'empty'); keys.add('vList'); values.add(new List<String>()); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'one'); keys.add('vList'); values.add(new List<String>{ rows[0].Id }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'two'); keys.add('vList'); values.add(new List<String>{ rows[1].Id, rows[0].Id }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'fifteen'); keys.add('vList'); values.add(new List<String>{ String.valueOf(rows[0].Id).substring(0, 15) }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'not an id'); keys.add('vList'); values.add(new List<String>{ 'abc' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null]'); keys.add('vList'); values.add(new List<String>{ null }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'empty text'); keys.add('vList'); values.add(new List<String>{ '' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'not an id and one'); keys.add('vList'); values.add(new List<String>{ 'abc', rows[0].Id }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'null and one'); keys.add('vList'); values.add(new List<String>{ null, rows[0].Id }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'other object'); keys.add('vList'); values.add(new List<String>{ UserInfo.getUserId() }); passed.add(true);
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
