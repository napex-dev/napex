// The rows a literal finds are compared with the same rows worked out from the dates, so the output holds on any day.
Date today = Date.today();
Date weekStart = today.toStartOfWeek();
Date monthStart = today.toStartOfMonth();
Date nextMonth = monthStart.addMonths(1);
Map<String, Date> days = new Map<String, Date>{
    'week start' => weekStart,
    'before week' => weekStart.addDays(-1),
    'week end' => weekStart.addDays(6),
    'after week' => weekStart.addDays(7),
    'month start' => monthStart,
    'before month' => monthStart.addDays(-1),
    'month end' => nextMonth.addDays(-1),
    'after month' => nextMonth
};
List<Task> tasks = new List<Task>();
for (String name : days.keySet()) { tasks.add(new Task(Subject = name, ActivityDate = days.get(name))); }
insert tasks;
Map<String, Date[]> spans = new Map<String, Date[]>{
    'THIS_WEEK' => new Date[]{ weekStart, weekStart.addDays(6) },
    'THIS_MONTH' => new Date[]{ monthStart, nextMonth.addDays(-1) }
};
for (String literal : new List<String>{ 'THIS_WEEK', 'THIS_MONTH' }) {
    Date first = spans.get(literal)[0];
    Date last = spans.get(literal)[1];
    for (String op : new List<String>{ '=', '!=', '<', '<=', '>', '>=' }) {
        Set<String> found = new Set<String>();
        for (Task t : Database.query('SELECT Subject FROM Task WHERE ActivityDate ' + op + ' ' + literal)) { found.add(t.Subject); }
        Set<String> worked = new Set<String>();
        for (String name : days.keySet()) {
            Date d = days.get(name);
            Boolean within = d >= first && d <= last;
            if ((op == '=' && within) || (op == '!=' && !within) || (op == '<' && d < first) || (op == '<=' && d <= last) || (op == '>' && d > last) || (op == '>=' && d >= first)) { worked.add(name); }
        }
        System.debug(literal + ' ' + op + ' ' + (found == worked));
    }
}
insert new Account(Name = 'This Period');
System.debug('created week ' + [SELECT COUNT() FROM Account WHERE CreatedDate = THIS_WEEK AND Name = 'This Period']);
System.debug('created month ' + [SELECT COUNT() FROM Account WHERE CreatedDate = THIS_MONTH AND Name = 'This Period']);
System.debug('created > month ' + [SELECT COUNT() FROM Account WHERE CreatedDate > THIS_MONTH AND Name = 'This Period']);
System.debug('created < week ' + [SELECT COUNT() FROM Account WHERE CreatedDate < THIS_WEEK AND Name = 'This Period']);
