// After-save flows on Sb_Flow__c whose entry conditions an earlier flow's update makes true, on the nested save of the same record.
// Mode rev_cl1a: Sb_Rev_Cl_1_Writer (entry rev_cl1a) sets Mode to rev_cl1b; Sb_Rev_Cl_1_Reader (entry rev_cl1b, runs BEFORE the writer by name) makes the Task reader1:<Name>.
// Mode rev_cl2a: Sb_Rev_Cl_2_Writer sets Mode to rev_cl2b; Sb_Rev_Cl_2_Reader (entry rev_cl2b, runs AFTER the writer) makes the Task reader2:<Name>.
// Does a reader whose entry conditions were not met when the record was first saved run once the nested save meets them? And one that comes after the writer in the same pass?
List<String> out = new List<String>();
for (String mode : new String[]{ 'rev_cl1a', 'rev_cl2a' }) {
    insert new Sb_Flow__c(Name = mode, Mode__c = mode);
    out.add(mode + ' row ' + [SELECT Mode__c FROM Sb_Flow__c WHERE Name = :mode].Mode__c);
}
List<String> tasks = new List<String>();
for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) tasks.add(t.Subject);
out.add('tasks ' + tasks);
for (String s : out) System.debug(s);
