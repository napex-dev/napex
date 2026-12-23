Account a = new Account(Name = 'Acme');
FormulaEval.FormulaInstance d = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.DATE)
    .withFormula('DATE(2024, 2, 29) + 1')
    .build();
Object dr = d.evaluate(a);
System.debug('date ' + dr + ' json=' + JSON.serialize(dr));
System.debug('date is Date ' + (dr instanceof Date) + ' Datetime ' + (dr instanceof Datetime));
FormulaEval.FormulaInstance dt = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.DATETIME)
    .withFormula('DATETIMEVALUE("2024-02-29 10:30:00")')
    .build();
Object dtr = dt.evaluate(a);
System.debug('datetime ' + dtr + ' json=' + JSON.serialize(dtr));
System.debug('datetime is Datetime ' + (dtr instanceof Datetime) + ' Date ' + (dtr instanceof Date));
