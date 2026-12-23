// Without a type, a return type or a formula
try {
    Formula.builder().withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula('"a"').build();
    System.debug('no type built');
} catch (Exception e) {
    System.debug('no type -> ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Formula.builder().withType(Account.class).withFormula('"a"').build();
    System.debug('no return type built');
} catch (Exception e) {
    System.debug('no return type -> ' + e.getTypeName() + ': ' + e.getMessage());
}
try {
    Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).build();
    System.debug('no formula built');
} catch (Exception e) {
    System.debug('no formula -> ' + e.getTypeName() + ': ' + e.getMessage());
}
// a template
FormulaEval.FormulaInstance tpl = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .parseAsTemplate(true)
    .withFormula('Hello {!Name}, welcome')
    .build();
System.debug('template ' + tpl.evaluate(new Account(Name = 'Acme')));
System.debug('template referenced ' + tpl.getReferencedFields());
// a literal with no field
FormulaEval.FormulaInstance lit = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .withFormula('"a"')
    .build();
System.debug('literal referenced ' + lit.getReferencedFields());
System.debug('literal referenced size ' + lit.getReferencedFields().size());
