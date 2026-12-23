// Flow.Interview.<Name>.class and Type.forName of a flow that exists (Sb_Make_Trig), and of the Flow.Interview class itself.
Type byLiteral = Flow.Interview.Sb_Make_Trig.class;
System.debug('literal name ' + byLiteral.getName());
System.debug('literal string ' + byLiteral);
Type base = Flow.Interview.class;
System.debug('base name ' + base.getName());
System.debug('base equal ' + (base == byLiteral));
for (String name : new List<String>{ 'Flow.Interview.Sb_Make_Trig', 'flow.interview.sb_make_trig', 'Flow.Interview' }) {
    try {
        Type t = Type.forName(name);
        System.debug('forName ' + name + ' null ' + (t == null) + ' name ' + (t == null ? null : t.getName()) + ' equal ' + (t == byLiteral));
    } catch (Exception e) { System.debug('forName ' + name + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Object o = new Flow.Interview.Sb_Make_Trig(new Map<String, Object>());
System.debug('instance of Flow.Interview ' + (o instanceof Flow.Interview));
