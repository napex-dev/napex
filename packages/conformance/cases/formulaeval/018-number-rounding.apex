Account a = new Account(Name = 'Acme');
String[] formulas = new String[] { '2.5', '3.5', '-2.5', '3.7', '-3.7', '0.1 + 0.2', '1 / 4', '2 / 3' };
FormulaEval.FormulaReturnType[] types = new FormulaEval.FormulaReturnType[] {
    FormulaEval.FormulaReturnType.INTEGER, FormulaEval.FormulaReturnType.LONG, FormulaEval.FormulaReturnType.DOUBLE
};
for (String f : formulas) {
    for (FormulaEval.FormulaReturnType t : types) {
        Object r = Formula.builder().withType(Account.class).withReturnType(t).withFormula(f).build().evaluate(a);
        System.debug(f + ' as ' + t + ' = ' + r);
    }
}
