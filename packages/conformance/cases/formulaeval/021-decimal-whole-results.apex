Account a = new Account(Name = 'Acme', NumberOfEmployees = 7);
Object field = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.DECIMAL).withFormula('NumberOfEmployees * 2').build().evaluate(a);
System.debug('field product as DECIMAL = ' + field);
Object literal = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.DECIMAL).withFormula('14').build().evaluate(a);
System.debug('literal as DECIMAL = ' + literal);
