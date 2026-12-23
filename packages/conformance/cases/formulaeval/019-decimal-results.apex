Account a = new Account(Name = 'Acme');
String[] formulas = new String[] { '2.5', '-3.7', '0.1 + 0.2', '1 / 4' };
for (String f : formulas) {
    Object r = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.DECIMAL).withFormula(f).build().evaluate(a);
    System.debug(f + ' as DECIMAL = ' + r);
}
