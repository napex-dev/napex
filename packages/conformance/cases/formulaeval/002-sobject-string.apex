FormulaEval.FormulaBuilder b = Formula.builder();
FormulaEval.FormulaInstance fx = b
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .withFormula('Name & "-" & Description')
    .build();
Account a = new Account(Name = 'Acme', Description = 'Big');
Object r = fx.evaluate(a);
System.debug('result ' + r);
System.debug('is string ' + (r instanceof String));
Account noDescription = new Account(Name = 'Acme');
Object n = fx.evaluate(noDescription);
System.debug('null field ' + n);
System.debug('null field is null ' + (n == null));
System.debug('referenced ' + fx.getReferencedFields());
