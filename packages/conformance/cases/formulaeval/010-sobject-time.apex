FormulaEval.FormulaInstance t = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.TIME)
    .withFormula('TIMEVALUE("10:30:00.000")')
    .build();
Object tr = t.evaluate(new Account(Name = 'Acme'));
System.debug('time ' + tr + ' json=' + JSON.serialize(tr));
System.debug('time is Time ' + (tr instanceof Time));
