Account a = new Account(Name = 'Acme', AnnualRevenue = 10);
Object third = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.DECIMAL).withFormula('AnnualRevenue / 3').build().evaluate(a);
System.debug('10 / 3 as DECIMAL = ' + third);
Object twoThirds = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.DECIMAL).withFormula('2 / 3').build().evaluate(a);
System.debug('2 / 3 as DECIMAL = ' + twoThirds);
