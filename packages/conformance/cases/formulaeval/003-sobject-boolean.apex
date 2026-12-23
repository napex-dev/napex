FormulaEval.FormulaInstance fx = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.BOOLEAN)
    .withFormula('Name = "Acme"')
    .build();
Object yes = fx.evaluate(new Account(Name = 'Acme'));
Object no = fx.evaluate(new Account(Name = 'Other'));
System.debug('yes ' + yes + ' ' + (yes instanceof Boolean));
System.debug('no ' + no);
FormulaEval.FormulaInstance contains = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.BOOLEAN)
    .withFormula('CONTAINS(Description, "example")')
    .build();
Object nullInput = contains.evaluate(new Account(Name = 'Acme'));
System.debug('contains with null field ' + nullInput);
System.debug('contains with null field is null ' + (nullInput == null));
System.debug('contains matching ' + contains.evaluate(new Account(Description = 'an example')));
