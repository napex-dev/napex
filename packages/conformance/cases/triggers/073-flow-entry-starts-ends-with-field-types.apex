// Starts With and Ends With in entry conditions on email, url, phone, text area, lookup and Id fields, Starts With on a multi-select and Ends With on a picklist.
// Each Sb_Pb_<tag> flow makes a Task cond:<tag>:<Name> when its condition holds and Tag__c is 'c':
// mail sw 'AB' ew '.COM', url sw 'HTTPS://' ew '/Ab', tel sw '+45' ew '99' swx '4512', memo sw 'AB' ew 'ab', kin (a lookup to User) sw '005' ew '',
// owner_sw OwnerId '005', id_sw Id 'A', id_swl Id 'a', multi_sw Multi__c 'red', multi_sws Multi__c 'Red;Blue', pick_ew Pick__c 'ED'.
static void report(List<Sb_Cond__c> rows) {
    insert rows;
    Map<String, List<String>> met = new Map<String, List<String>>();
    for (Task t : [SELECT Subject FROM Task WHERE Subject LIKE 'cond:%' ORDER BY Subject]) {
        List<String> parts = t.Subject.split(':', 3);
        if (!met.containsKey(parts[2])) met.put(parts[2], new List<String>());
        met.get(parts[2]).add(parts[1]);
    }
    for (Sb_Cond__c row : rows) System.debug(row.Name + ' = ' + (met.containsKey(row.Name) ? String.join(met.get(row.Name), ' ') : ''));
    delete [SELECT Id FROM Task WHERE Subject LIKE 'cond:%'];
}
static Sb_Cond__c row(String name, String field, Object value) {
    Sb_Cond__c r = new Sb_Cond__c(Name = name, Tag__c = 'c');
    if (field != null) r.put(field, value);
    return r;
}
static void values(String field, List<String> values) {
    List<Sb_Cond__c> rows = new List<Sb_Cond__c>();
    for (String v : values) rows.add(row(field + ' ' + rows.size(), field, v));
    report(rows);
    for (Sb_Cond__c r : Database.query('SELECT Name, ' + field + ' FROM Sb_Cond__c WHERE Id IN :rows ORDER BY Name')) System.debug(r.Name + ' holds [' + r.get(field) + ']');
}
report(new List<Sb_Cond__c>{ row('all null', null, null) });
values('Mail__c', new List<String>{ 'ab@x.com', 'AB@X.COM', 'xy@x.dk', 'xab@x.comx' });
values('Site__c', new List<String>{ 'https://x.com/Ab', 'HTTPS://X.COM/AB', 'www.x.dk/abx', 'x https://', ' https://x.com/ab ' });
values('Tel__c', new List<String>{ '+45 12 34 56 99', '+4512345699', '45123499', '4512345678', '(45) 12 99', '12345678' });
values('Memo__c', new List<String>{ 'Ab', 'ab\nmore', 'x\nAB', 'ab\n', ' ab ', 'xx' });
values('Multi__c', new List<String>{ 'Red', 'Blue', 'Red;Blue', 'Blue;Red' });
values('Pick__c', new List<String>{ 'Red', 'Blue' });
report(new List<Sb_Cond__c>{ row('kin set', 'Kin__c', UserInfo.getUserId()) });
