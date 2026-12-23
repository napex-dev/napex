// Flow.Interview.<Name>.class and Type.forName of a flow the org does not have.
Type byLiteral = Flow.Interview.Sb_No_Such_Flow.class;
System.debug('literal null ' + (byLiteral == null));
System.debug('literal name ' + (byLiteral == null ? null : byLiteral.getName()));
System.debug('equal to base ' + (byLiteral == Flow.Interview.class));
try {
    Type byName = Type.forName('Flow.Interview.Sb_No_Such_Flow');
    System.debug('forName null ' + (byName == null));
    System.debug('forName name ' + (byName == null ? null : byName.getName()));
} catch (Exception e) { System.debug('forName ' + e.getTypeName() + ': ' + e.getMessage()); }
