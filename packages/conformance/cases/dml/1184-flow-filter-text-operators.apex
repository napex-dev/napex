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
    modes.add(m); labels.add(m + ' ' + 'unset'); keys.add('vText'); values.add(null); passed.add(false);
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\' \''); keys.add('vText'); values.add(' '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'alpha\''); keys.add('vText'); values.add('alpha'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'ALPHA\''); keys.add('vText'); values.add('ALPHA'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'bet\''); keys.add('vText'); values.add('bet'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'pha B\''); keys.add('vText'); values.add('pha B'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'%\''); keys.add('vText'); values.add('%'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'_\''); keys.add('vText'); values.add('_'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'a%\''); keys.add('vText'); values.add('a%'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'a_b\''); keys.add('vText'); values.add('a_b'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'a%b\''); keys.add('vText'); values.add('a%b'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\\\\\''); keys.add('vText'); values.add('\\'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\\\\%\''); keys.add('vText'); values.add('\\%'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\\\'\''); keys.add('vText'); values.add('\''); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'*\''); keys.add('vText'); values.add('*'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'a*\''); keys.add('vText'); values.add('a*'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'é\''); keys.add('vText'); values.add('é'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'E\''); keys.add('vText'); values.add('E'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'zzz\''); keys.add('vText'); values.add('zzz'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'alpha \''); keys.add('vText'); values.add('alpha '); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\' Beta\''); keys.add('vText'); values.add(' Beta'); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'Alpha Beta!\''); keys.add('vText'); values.add('Alpha Beta!'); passed.add(true);
}
for (String m : new List<String>{ 'contains_or', 'contains_not', 'starts_or', 'starts_not', 'ends_or', 'ends_not' }) {
    modes.add(m); labels.add(m + ' ' + 'null'); keys.add('vText'); values.add(null); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'\''); keys.add('vText'); values.add(''); passed.add(true);
    modes.add(m); labels.add(m + ' ' + '\'alpha\''); keys.add('vText'); values.add('alpha'); passed.add(true);
}
modes.add('contains_empty'); labels.add('contains_empty literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('starts_empty'); labels.add('starts_empty literal'); keys.add('vText'); values.add('unused'); passed.add(false);
modes.add('ends_empty'); labels.add('ends_empty literal'); keys.add('vText'); values.add('unused'); passed.add(false);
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
