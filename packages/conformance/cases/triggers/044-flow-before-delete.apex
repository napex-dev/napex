List<String> out = new List<String>();
List<Sb_Entry__c> rows = new List<Sb_Entry__c>{ new Sb_Entry__c(Name = 'locked', Status__c = 'locked'), new Sb_Entry__c(Name = 'open', Status__c = 'open') };
insert rows;
Trg_EntryLog.lines.clear();
try {
    delete rows;
    out.add('A deleted');
} catch (Exception e) {
    out.add('A ' + e.getTypeName() + ' ' + e.getMessage());
}
for (String s : Trg_EntryLog.lines) out.add('B ' + s);
out.add('C left ' + [SELECT COUNT() FROM Sb_Entry__c]);
for (String s : out) System.debug(s);
