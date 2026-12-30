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
for (String m : new List<String>{ 'contains', 'starts', 'ends' }) {
    modes.add(m); labels.add(m + ' ' + 'lead space'); keys.add('vText'); values.add(' alpha'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'lead space Beta'); keys.add('vText'); values.add(' Beta'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'lead two spaces'); keys.add('vText'); values.add('  Beta'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'trail two spaces'); keys.add('vText'); values.add('alpha   '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'both'); keys.add('vText'); values.add(' Beta '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'trail tab'); keys.add('vText'); values.add('alpha\t'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'lead tab'); keys.add('vText'); values.add('\tBeta'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'trail newline'); keys.add('vText'); values.add('alpha\n'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'tab only'); keys.add('vText'); values.add('\t'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'newline only'); keys.add('vText'); values.add('\n'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'spaces only'); keys.add('vText'); values.add('   '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'nbsp only'); keys.add('vText'); values.add('\u00A0'); passed.add(true);
}
for (String m : new List<String>{ 'in', 'notin' }) {
    modes.add(m); labels.add(m + ' ' + '[null,null]'); keys.add('vList'); values.add(new List<String>{ null, null }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[null,a_b]'); keys.add('vList'); values.add(new List<String>{ null, 'a_b' }); passed.add(true);
}
for (String m : new List<String>{ 'in_or', 'notin_not', 'in_not' }) {
    modes.add(m); labels.add(m + ' ' + '[null,alpha]'); keys.add('vList'); values.add(new List<String>{ null, 'alpha' }); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '[empty text]'); keys.add('vList'); values.add(new List<String>{ '' }); passed.add(true);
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
for (List<String> vals : new List<List<String>>{ new List<String>(), new List<String>{ null }, new List<String>{ '' }, new List<String>{ null, 'alpha' } }) {
    String line = 'soql ' + vals + ' in:';
    for (Sb_Flow__c row : [SELECT Name FROM Sb_Flow__c WHERE Mode__c = 'fop' AND Note__c IN :vals ORDER BY Name]) line += ' ' + row.Name;
    line += ' | not in:';
    for (Sb_Flow__c row : [SELECT Name FROM Sb_Flow__c WHERE Mode__c = 'fop' AND Note__c NOT IN :vals ORDER BY Name]) line += ' ' + row.Name;
    System.debug(line);
}
