FormulaEval.FormulaInstance ok = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .withFormula('Name')
    .build();
try {
    System.debug(ok.evaluate(new Contact(LastName = 'x')));
} catch (Exception e) {
    System.debug('wrong sobject -> ' + e.getTypeName() + ': ' + e.getMessage());
}
