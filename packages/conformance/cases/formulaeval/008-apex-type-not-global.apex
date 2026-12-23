try {
    Formula.builder().withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withType(Sb_FxHidden.class).withFormula('record.Name = "x"').build();
    System.debug('built');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
try {
    Formula.builder().withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withType(Sb_FxAccountRecord.class).withFormula('nothere = 1').build();
    System.debug('built');
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
