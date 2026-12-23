class Sb_Sched {
    public Date start;
    public Decimal amount;
    public String name;
}
String text = '{"001000000000001AAA":[{"start":"2026-01-02","amount":10.5,"name":"a"},{"start":"2026-02-02","amount":11,"name":"b"}],"001000000000002AAA":[]}';
Map<Id, List<Sb_Sched>> parsed = (Map<Id, List<Sb_Sched>>) JSON.deserialize(text, Map<Id, List<Sb_Sched>>.class);
System.debug(parsed.size());
for (Id k : new List<Id>(parsed.keySet())) {
    List<Sb_Sched> rows = parsed.get(k);
    System.debug(k + ' ' + rows.size());
    for (Sb_Sched s : rows) System.debug(s.start + ' ' + s.amount + ' ' + s.name);
}
Map<String, List<Sb_Sched>> byText = (Map<String, List<Sb_Sched>>) JSON.deserialize(text, Map<String, List<Sb_Sched>>.class);
System.debug(byText.keySet().size());
Map<String, Sb_Sched> single = (Map<String, Sb_Sched>) JSON.deserialize('{"x":{"name":"n"}}', Map<String, Sb_Sched>.class);
System.debug(single.get('x').name);
