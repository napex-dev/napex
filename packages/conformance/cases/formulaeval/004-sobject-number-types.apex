Account a = new Account(Name = 'Acme', NumberOfEmployees = 7, AnnualRevenue = 10);
FormulaEval.FormulaReturnType[] types = new FormulaEval.FormulaReturnType[] {
    FormulaEval.FormulaReturnType.INTEGER,
    FormulaEval.FormulaReturnType.LONG,
    FormulaEval.FormulaReturnType.DOUBLE
};
for (FormulaEval.FormulaReturnType t : types) {
    FormulaEval.FormulaInstance fx = Formula.builder()
        .withType(Account.class)
        .withReturnType(t)
        .withFormula('NumberOfEmployees * 2')
        .build();
    Object r = fx.evaluate(a);
    System.debug(t + ' ' + r + ' json=' + JSON.serialize(r));
}
for (FormulaEval.FormulaReturnType t : types) {
    FormulaEval.FormulaInstance fx = Formula.builder()
        .withType(Account.class)
        .withReturnType(t)
        .withFormula('AnnualRevenue / 3')
        .build();
    Object r = fx.evaluate(a);
    System.debug('divided ' + t + ' ' + r + ' json=' + JSON.serialize(r));
}
FormulaEval.FormulaInstance blank = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.DECIMAL)
    .withFormula('AnnualRevenue + 1')
    .build();
System.debug('blank revenue ' + blank.evaluate(new Account(Name = 'x')));
