// ORDER BY a picklist field when rows hold values the picklist does not list (dlrs concatenates 'Won', 'Lost' stage names ordered by StageName).
// Pick__c lists 'Go' then '3. Done'; the rows hold those, values it does not list, and null.
// Each value once: the order of rows with equal keys is not defined.
List<String> picks = new List<String>{ 'Zed', 'Go', 'Alpha', '3. Done', 'Mid', 'Alpha2', null, 'beta' };
List<Sb_Changed__c> rows = new List<Sb_Changed__c>();
for (Integer i = 0; i < picks.size(); i++) rows.add(new Sb_Changed__c(Name = 'ord' + i, Watch__c = 'ord', Pick__c = picks[i], Other__c = 'o' + Math.mod(i, 2)));
insert rows;

void show(String title, List<Sb_Changed__c> found) {
    List<String> out = new List<String>();
    for (Sb_Changed__c r : found) out.add(r.Name + ':' + r.Pick__c);
    System.debug(title + ' ' + String.join(out, ' '));
}

show('asc', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Pick__c]);
show('desc', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Pick__c DESC]);
show('asc nulls last', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Pick__c ASC NULLS LAST]);
show('desc nulls first', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Pick__c DESC NULLS FIRST]);
show('other then pick', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Other__c, Pick__c]);
show('pick then name desc', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Pick__c, Name DESC]);
show('by name', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' ORDER BY Name DESC]);
show('unordered', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord']);
show('only unlisted', [SELECT Name, Pick__c FROM Sb_Changed__c WHERE Watch__c = 'ord' AND Pick__c IN ('Zed', 'Alpha', 'Alpha2', 'Mid', 'beta') ORDER BY Pick__c]);
