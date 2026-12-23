FormulaEval.FormulaInstance ok = Formula.builder()
    .withType(Account.class)
    .withReturnType(FormulaEval.FormulaReturnType.STRING)
    .withFormula('Name')
    .build();
try {
    System.debug('null input ' + ok.evaluate(null));
} catch (Exception e) {
    System.debug('null input -> ' + e.getTypeName() + ': ' + e.getMessage());
}
