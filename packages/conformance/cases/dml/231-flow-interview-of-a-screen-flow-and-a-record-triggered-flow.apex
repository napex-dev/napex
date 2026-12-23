// Flow.Interview.createInterview of flows that are not autolaunched: Sb_Rev_Screen (a screen flow: a screen between "before" and "after") and
// Sb_Rev_Task (record-triggered after save, entry condition Mode__c = rev_task, makes a Task named for $Record.Name). The org refuses a Subflow element
// that points at either (deploy error), so only Apex can start them.
List<String> out = new List<String>();
for (String name : new String[]{ 'Sb_Rev_Screen', 'Sb_Rev_Task' }) {
    try {
        Flow.Interview i = Flow.Interview.createInterview(name, new Map<String, Object>());
        out.add(name + ' created');
        i.start();
        out.add(name + ' started');
    } catch (Exception e) {
        out.add(name + ' ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
List<String> subjects = new List<String>();
for (Task t : [SELECT Subject FROM Task]) subjects.add(t.Subject);
out.add('tasks ' + subjects);
for (String s : out) System.debug(s);
