List<Sb_Flow__c> rows = new List<Sb_Flow__c>();
List<String> notes = new List<String>{ 'Alpha Beta', 'alpha', 'ALPHABET', 'a%b', 'a_b', 'axb', 'a\\b', null, 'éclair', 'o\'k', '100% sure_thing', 'a*b', '100.0', '100' };
List<Decimal> scores = new List<Decimal>{ 1, 2, 1.5, 0, -1, 3, null, null, 4, 5, 6, 7, 8, 9 };
for (Integer n = 0; n < notes.size(); n++) {
    rows.add(new Sb_Flow__c(Name = 'r' + String.valueOf(101 + n).substring(1), Mode__c = 'fop', Note__c = notes[n], Score__c = scores[n]));
}
insert rows;
List<String> modes = new List<String>();
List<String> labels = new List<String>();
List<String> keys = new List<String>();
List<Object> values = new List<Object>();
List<Boolean> passed = new List<Boolean>();
for (String m : new List<String>{ 'in_single', 'notin_single' }) {
    modes.add(m); labels.add(m + ' ' + 'unset'); keys.add('vText'); values.add(null); passed.add(false);
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'alpha'); keys.add('vText'); values.add('alpha'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'ALPHA'); keys.add('vText'); values.add('ALPHA'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'alpha space'); keys.add('vText'); values.add('alpha '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'alpha,a_b'); keys.add('vText'); values.add('alpha,a_b'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'alp'); keys.add('vText'); values.add('alp'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '%'); keys.add('vText'); values.add('%'); passed.add(true);
}
modes.add('in_literal'); labels.add('in_literal literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('notin_literal'); labels.add('notin_literal literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('in_emptylit'); labels.add('in_emptylit literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('notin_emptylit'); labels.add('notin_emptylit literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('contains_number'); labels.add('contains_number literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('starts_number'); labels.add('starts_number literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('ends_number'); labels.add('ends_number literal'); keys.add('vText'); values.add('unused'); passed.add(false);
for (String m : new List<String>{ 'contains_id', 'starts_id', 'ends_id' }) {
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'whole'); keys.add('vText'); values.add(rows[0].Id); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'fifteen'); keys.add('vText'); values.add(String.valueOf(rows[0].Id).substring(0, 15)); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'lower'); keys.add('vText'); values.add(String.valueOf(rows[0].Id).toLowerCase()); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'prefix'); keys.add('vText'); values.add(String.valueOf(rows[0].Id).substring(0, 3)); passed.add(true);
    modes.add(m); labels.add(m + ' ' + 'last four'); keys.add('vText'); values.add(String.valueOf(rows[0].Id).substring(14)); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'%\''); keys.add('vText'); values.add('%'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'zzz\''); keys.add('vText'); values.add('zzz'); passed.add(true);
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
