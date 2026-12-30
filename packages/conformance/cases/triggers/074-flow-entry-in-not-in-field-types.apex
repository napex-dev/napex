// In and Not In in entry conditions on email, phone, url and text area fields. Each Sb_Pb_<field>_in and _notin flow makes a Task cond:<tag>:<Name> when its condition holds and Tag__c is 'd':
// mail 'ab@x.com,cd@x.com', tel '12345678,+45 99', url 'https://x.com,www.x.dk', memo 'Ab,cd'.
// In or Not In on a lookup field deploys, but the save then dies with UNKNOWN_EXCEPTION that no catch sees, so no flow here has one.
static void values(String field, List<String> values) {
    List<Sb_Cond__c> rows = new List<Sb_Cond__c>();
    for (String v : values) {
        Sb_Cond__c r = new Sb_Cond__c(Name = field + ' ' + rows.size() + ' [' + v + ']', Tag__c = 'd');
        r.put(field, v);
        rows.add(r);
    }
    insert rows;
    Map<String, List<String>> met = new Map<String, List<String>>();
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'cond:%' ORDER BY Subject]) {
        List<String> parts = t.Subject.split(':', 3);
        if (!parts[1].startsWith(field.substringBefore('__').toLowerCase().replace('site', 'url'))) continue;
        if (!met.containsKey(parts[2])) met.put(parts[2], new List<String>());
        met.get(parts[2]).add(parts[1]);
    }
    for (Sb_Cond__c r : rows) System.debug(r.Name + ' = ' + (met.containsKey(r.Name) ? String.join(met.get(r.Name), ' ') : ''));
    delete [SELECT Id FROM Task WHERE Subject LIKE 'cond:%'];
}
values('Mail__c', new List<String>{ 'ab@x.com', 'AB@X.COM', 'cd@x.com', 'zz@x.com', null });
values('Tel__c', new List<String>{ '12345678', '+45 99', '12345678,+45 99', '1234', '87654321', null });
values('Site__c', new List<String>{ 'https://x.com', 'HTTPS://X.COM', 'www.x.dk', 'https://x.com,www.x.dk', 'x.dk', null });
values('Memo__c', new List<String>{ 'Ab', 'AB', 'cd', 'Ab,cd', 'zz', null, ' Ab ' });
