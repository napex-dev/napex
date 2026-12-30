// Starts With, Ends With, In and Not In in entry conditions. Each Sb_Op_E_<tag> flow makes a Task op:<tag>:<Name> when its condition holds and Other__c (Mode__c) is 'op':
// sw/ew 'Ab', sw0/ew0 '', in/notin 'Ab,cd e;fg, hi', in0/notin0 '', pickin Pick__c In 'go,3. Done', picksw Pick__c 'g', multiew Multi__c Ends With 'red',
// in1/notin1 'ab', in2 'ab;cd', in3 'ab,cd', in4 ('ab', 'cd'), in5 ["ab","cd"], pickin1 Pick__c In 'Go'.
// In and Not In on a number, checkbox or multi-select field deploy, but the save then dies with UNKNOWN_EXCEPTION that no catch sees, so no flow here has one.
static void report(List<String> names) {
    Map<String, List<String>> met = new Map<String, List<String>>();
    List<Task> tasks = [SELECT Subject FROM Task ORDER BY Subject];
    for (Task t : tasks) {
        if (!t.Subject.startsWith('op:')) continue;
        List<String> parts = t.Subject.split(':', 3);
        if (!met.containsKey(parts[2])) met.put(parts[2], new List<String>());
        met.get(parts[2]).add(parts[1]);
    }
    for (String name : names) {
        List<String> tags = met.containsKey(name) ? met.get(name) : new List<String>();
        tags.sort();
        System.debug(name + ' ' + String.join(tags, ' '));
    }
    delete tasks;
}
static void watch(List<String> values) {
    List<Sb_Changed__c> rows = new List<Sb_Changed__c>();
    List<String> names = new List<String>();
    for (String v : values) {
        String name = names.size() + ' [' + v + ']';
        names.add(name);
        rows.add(new Sb_Changed__c(Name = name, Other__c = 'op', Watch__c = v));
    }
    insert rows;
    report(names);
}
watch(new List<String>{ 'abxx', 'ABxx', 'xxab', 'xxAB', 'ab', 'AB', 'a', 'xaby', null, '', ' ab', 'ab ' });
watch(new List<String>{ 'cd e', 'CD E', 'cd', 'e', 'fg', ' hi', 'hi', 'cd e;fg', 'e;fg', 'Ab,cd e;fg, hi', 'Ab,cd e', ',' });
watch(new List<String>{ ';', 'xx', 'cd e ', ' cd e' });
List<Sb_Changed__c> picks = new List<Sb_Changed__c>();
List<String> pickNames = new List<String>();
for (String v : new List<String>{ 'Go', '3. Done', 'go,3. Done', 'Gone', null }) {
    pickNames.add('pick ' + v);
    picks.add(new Sb_Changed__c(Name = 'pick ' + v, Other__c = 'op', Pick__c = v));
}
for (String v : new List<String>{ 'Red', 'Blue', 'Red;Blue', 'Blue;Red', null }) {
    pickNames.add('multi ' + v);
    picks.add(new Sb_Changed__c(Name = 'multi ' + v, Other__c = 'op', Multi__c = v));
}
insert picks;
report(pickNames);
