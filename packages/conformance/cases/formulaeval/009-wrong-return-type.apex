FormulaEval.FormulaReturnType[] types = new FormulaEval.FormulaReturnType[] {
    FormulaEval.FormulaReturnType.BOOLEAN, FormulaEval.FormulaReturnType.INTEGER, FormulaEval.FormulaReturnType.DATE, FormulaEval.FormulaReturnType.STRING
};
for (FormulaEval.FormulaReturnType t : types) {
    try {
        Formula.builder().withType(Account.class).withReturnType(t).withFormula('Name').build();
        System.debug(t + ' built');
    } catch (Exception e) {
        System.debug(t + ' -> ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
